#!/usr/bin/env python3
"""Overlay exact segmentation masks on RGB; compare fixed MAE and legacy V2 model."""
import csv,json,sys
from pathlib import Path
import cv2,numpy as np,torch
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt
from PIL import Image
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
sys.path.insert(0,str(ROOT/"src"))
from cyanobacteria_mae.train_segmentation import Config,CyanobacteriaSegDataset,TransformedSubset,build_transforms,DeepLabV3PlusMitNet,load_model_state,confusion_matrix
torch.set_num_threads(4);cv2.setNumThreads(1);torch.backends.cudnn.benchmark=True
samples=json.loads((OUT/"visual_examples/manifest.json").read_text())["examples"]
legacy_folder=ROOT/"docs/analysis/v2-group-s42-legacy-exploration/test"
with (legacy_folder/"per_image_metrics.csv").open() as f:
    legacy_reference={r["image"]:r for r in csv.DictReader(f)}
legacy_path=ROOT/"checkpoints/refine-v2/best.pt"
payload=torch.load(legacy_path,map_location="cpu",weights_only=False)
assert payload["config"]["encoder_name"]=="mit_b3"
assert payload["config"]["input_crop_size"]==896
legacy_epoch=payload["epoch"];del payload
ds=CyanobacteriaSegDataset(ROOT/"data/蓝藻-分割/v2/dataset","images","masks_v2")
index={p.name:i for i,p in enumerate(ds.images)}
names=(OUT/"evals/low_contrast/eval_list.txt").read_text().splitlines()
transform=build_transforms(Config(input_crop_size=896),training=False)
mae=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
legacy=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
legacy.load_state_dict(load_model_state(legacy_path,torch.device("cuda")),strict=True)
folder=OUT/"overlay_examples";folder.mkdir(exist_ok=True)
color=np.array([255,40,180],dtype=np.float32)
def overlay(rgb,mask):
    painted=rgb.copy()
    fg=mask.astype(bool)
    painted[fg]=np.rint(.68*rgb[fg]+.32*color).astype(np.uint8)
    contours,_=cv2.findContours(mask.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(painted,contours,-1,(255,40,180),2,lineType=cv2.LINE_AA)
    return painted
def evaluate(logits,mask):
    matrix=confusion_matrix(logits,mask.unsqueeze(0).cuda()).cpu().numpy()
    tn,fp,fn,tp=map(int,matrix.ravel())
    fg=tp/max(1,tp+fp+fn);bg=tn/max(1,tn+fp+fn)
    return {"confusion":[tn,fp,fn,tp],"foreground_iou":fg,"miou":(fg+bg)/2}
records=[];loaded=None
for order,sample in enumerate(samples,1):
    name=sample["image"];expert=sample["selected_expert"]
    pos=names.index(name);start=pos//2*2
    subset=TransformedSubset(ds,[index[n] for n in names[start:start+2]],transform)
    items=[subset[i] for i in range(len(subset))]
    batch=torch.stack([r["image"] for r in items]).cuda()
    if loaded!=expert:
        mae.load_state_dict(load_model_state(ROOT/f"checkpoints/exp-20261004-v1-mechanism-{expert}/best.pt",torch.device("cuda")),strict=True)
        loaded=expert
    with torch.inference_mode(),torch.autocast("cuda",dtype=torch.float16):
        mae_logits=mae(batch);legacy_logits=legacy(batch)
    j=pos-start;item=items[j]
    masks=[item["mask"].numpy(),mae_logits.argmax(1)[j].cpu().numpy(),legacy_logits.argmax(1)[j].cpu().numpy()]
    rgb=np.clip(np.rint((item["image"].numpy().transpose(1,2,0)*np.array([.229,.224,.225])+np.array([.485,.456,.406]))*255),0,255).astype(np.uint8)
    scores={"mae":evaluate(mae_logits[j:j+1],item["mask"]),"legacy_v2":evaluate(legacy_logits[j:j+1],item["mask"])}
    for model,reference in (("mae",sample["saved_fg_iou"]),("legacy_v2",float(legacy_reference[name]["foreground_iou"]))):
        assert abs(scores[model]["foreground_iou"]-reference)<.001,(name,model,reference,scores[model])
    panels=[rgb]+[overlay(rgb,m) for m in masks]
    for label,panel in zip(("original","ground-truth","mae","legacy-v2"),panels):
        Image.fromarray(panel).save(folder/f"{order:02d}-{label}.png")
    titles=["Original RGB","Ground truth (V2)",f"MAE | fg IoU {100*scores['mae']['foreground_iou']:.2f}%",
            f"Previous V2 | fg IoU {100*scores['legacy_v2']['foreground_iou']:.2f}%"]
    for count in (3,4):
        fig,axes=plt.subplots(1,count,figsize=(4*count,4.7),facecolor="white")
        for ax,panel,title in zip(axes,panels[:count],titles[:count]):
            ax.imshow(panel);ax.set_title(title,fontsize=13,pad=9);ax.axis("off")
        fig.suptitle(name,fontsize=12,y=.99)
        fig.text(.5,.018,"Pink fill + outline = segmented foreground; identical RGB and 896 x 896 ROI in every panel",
                 ha="center",fontsize=10,color="#444444")
        fig.subplots_adjust(left=.009,right=.991,bottom=.065,top=.87,wspace=.025)
        fig.savefig(folder/f"{order:02d}-overlay-{count}panel.png",dpi=140)
        plt.close(fig)
    records.append({"image":name,"selected_expert":expert,**scores,"grid3":f"{order:02d}-overlay-3panel.png","grid4":f"{order:02d}-overlay-4panel.png"})
manifest={"scope":"Four same examples as previous visualization; actual model inference. Shared V2 ground truth and identical 896 ROI. Legacy V2 model has train/test overlap and is not a fair unseen-date generalization baseline.",
 "legacy_checkpoint":str(legacy_path),"legacy_epoch":legacy_epoch,"overlay":{"rgb":[255,40,180],"alpha":.32,"contour_width_pixels":2},
 "validation":"strict state loading; same GT; per-image foreground IoU reproduced within 0.1 percentage point of previously saved values for both models",
 "examples":records}
(folder/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(manifest,ensure_ascii=False,indent=2))
