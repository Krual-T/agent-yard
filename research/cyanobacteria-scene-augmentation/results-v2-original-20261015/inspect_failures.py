#!/usr/bin/env python3
"""Inspect four large false-negative cases with the exact shared evaluation transform."""
import json, sys
from pathlib import Path
import cv2
import numpy as np
import torch
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
sys.path[:0]=[str(ROOT/"src")]
from cyanobacteria_mae.train_segmentation import Config, CyanobacteriaSegDataset, TransformedSubset, build_transforms, DeepLabV3PlusMitNet, load_model_state, confusion_matrix
torch.set_num_threads(4)
cv2.setNumThreads(1)
names=["DJI_20251016100502.jpg","DJI_20251110070624.jpg","DJI_20250616110520.jpg","DJI_20250901110821_0101_V.jpeg"]
rows={r["image"]:r for line in (OUT/"performance_matrix.jsonl").read_text().splitlines() for r in [json.loads(line)]}
ds=CyanobacteriaSegDataset(ROOT/"data/蓝藻-分割/v2/dataset","images","masks_v2")
index={p.name:i for i,p in enumerate(ds.images)}
subset=TransformedSubset(ds,[index[n] for n in names],build_transforms(Config(input_crop_size=896),training=False))
model=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
model.load_state_dict(load_model_state(ROOT/"checkpoints/exp-20261004-v1-mechanism-low_contrast/best.pt",torch.device("cuda")),strict=True)
fig,axes=plt.subplots(4,3,figsize=(12,16))
checks=[]
for i,n in enumerate(names):
    item=subset[i]
    assert rows[n]["selected_expert"]=="low_contrast"
    with torch.inference_mode(),torch.autocast("cuda",dtype=torch.float16):
        logits=model(item["image"].unsqueeze(0).cuda())
    pred=logits.argmax(1)[0].cpu().numpy()
    gt=item["mask"].numpy()
    rgb=np.clip((item["image"].numpy().transpose(1,2,0)*np.array([.229,.224,.225])+np.array([.485,.456,.406]))*255,0,255).astype(np.uint8)
    axes[i,0].imshow(rgb)
    axes[i,1].imshow(gt,vmin=0,vmax=1,cmap="gray")
    axes[i,2].imshow(pred,vmin=0,vmax=1,cmap="gray")
    axes[i,0].set_title(n,fontsize=9)
    axes[i,1].set_title(f"V2 ground truth ({gt.mean():.1%} foreground)")
    axes[i,2].set_title(f"MAE / low_contrast (fg IoU {rows[n]['performance']['low_contrast']['foreground_iou']:.2%})")
    c=confusion_matrix(logits,item["mask"].unsqueeze(0).cuda()).cpu().numpy().ravel()
    ref=np.array([rows[n]["performance"]["low_contrast"]["confusion"][k] for k in ("tn","fp","fn","tp")])
    checks.append({"image":n,"replay_max_count_difference":int(np.max(np.abs(c-ref))),
                   "gt_values":np.unique(gt).tolist(),"gt_fraction":float(gt.mean()),"pred_fraction":float(pred.mean())})
    for ax in axes[i]: ax.axis("off")
fig.tight_layout()
fig.savefig(OUT/"failure_examples.png",dpi=120)
(OUT/"inspection.json").write_text(json.dumps(checks,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(checks,ensure_ascii=False))
# Compare an overlapping original image and its versioned annotations.
n=names[-1];stem=Path(n).stem
v1=ROOT/"data/蓝藻-分割/v1/dataset"
old_i=next(p for p in (v1/"images").iterdir() if p.stem==stem)
old_m=next(p for p in (v1/"masks").iterdir() if p.stem==stem)
new_i=ROOT/"data/蓝藻-分割/v2/dataset/images"/n
new_m=ROOT/"data/蓝藻-分割/v2/dataset/masks_v2"/(stem+".png")
a,b=cv2.imread(str(old_i)),cv2.imread(str(new_i))
ma,mb=cv2.imread(str(old_m),0),cv2.imread(str(new_m),0)
comparison={"image":n,"v1_image_shape":a.shape,"v2_image_shape":b.shape,"same_rgb":bool(a.shape==b.shape and np.array_equal(a,b)),
 "v1_mask_shape":ma.shape,"v2_mask_shape":mb.shape,"v1_mask_values":np.unique(ma).tolist(),"v2_mask_values":np.unique(mb).tolist(),
 "mask_disagreement_fraction":float(np.mean((ma>0)!=(mb>0))) if ma.shape==mb.shape else None}
(OUT/"overlap_annotation_check.json").write_text(json.dumps(comparison,indent=2)+"\n")
print(json.dumps(comparison))
