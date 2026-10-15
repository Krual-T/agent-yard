#!/usr/bin/env python3
"""Hold RGB, routing and predictions fixed; score shared test images against both label versions."""
import json,sys
from pathlib import Path
import cv2,numpy as np,torch
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
sys.path[:0]=[str(ROOT/"src"),str(ROOT/"experiments/router-ties-code-20261007")]
from cyanobacteria_mae.train_segmentation import Config,CyanobacteriaSegDataset,TransformedSubset,build_transforms,DeepLabV3PlusMitNet,load_model_state,confusion_matrix,metrics_from_confusion
from train_rgb_router import roi_transform
torch.set_num_threads(4);cv2.setNumThreads(1)
rows=[json.loads(s) for s in (OUT/"performance_matrix.jsonl").read_text().splitlines()]
rows=[r for r in rows if r["v1_image_splits"]]
assert len(rows)==178
ds=CyanobacteriaSegDataset(ROOT/"data/蓝藻-分割/v2/dataset","images","masks_v2")
indices={p.name:i for i,p in enumerate(ds.images)}
old_masks={p.stem:p for p in (ROOT/"data/蓝藻-分割/v1/dataset/masks").iterdir() if p.is_file()}
totals={v:torch.zeros(2,2,dtype=torch.int64) for v in ("v1","v2")}
by_role={role:{v:torch.zeros(2,2,dtype=torch.int64) for v in ("v1","v2")} for role in ("train","val","test")}
per_image=[]
model=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
transform=build_transforms(Config(input_crop_size=896),training=False)
for expert in ("dark_shadow","low_contrast","glare_wave"):
    selected=[r for r in rows if r["selected_expert"]==expert]
    if not selected:continue
    model.load_state_dict(load_model_state(ROOT/f"checkpoints/exp-20261004-v1-mechanism-{expert}/best.pt",torch.device("cuda")),strict=True)
    subset=TransformedSubset(ds,[indices[r["image"]] for r in selected],transform)
    loader=torch.utils.data.DataLoader(subset,batch_size=2,num_workers=4,shuffle=False)
    offset=0
    for batch in loader:
        with torch.inference_mode(),torch.autocast("cuda",dtype=torch.float16):
            logits=model(batch["image"].cuda())
        for j,name in enumerate(batch["img_path"]):
            r=selected[offset+j];assert Path(name).name==r["image"]
            old=cv2.imread(str(old_masks[Path(name).stem]),0)
            old=roi_transform()(image=np.zeros((*old.shape,3),np.uint8),mask=old)["mask"]
            old=torch.from_numpy((old>127).astype(np.int64)).cuda()
            mats={"v1":confusion_matrix(logits[j:j+1],old.unsqueeze(0)).cpu(),
                  "v2":confusion_matrix(logits[j:j+1],batch["mask"][j:j+1].cuda()).cpu()}
            for version,mat in mats.items():
                totals[version]+=mat
                for role in r["v1_image_splits"]:by_role[role][version]+=mat
            per_image.append({"image":r["image"],"selected_expert":expert,
                              **{v:mat.tolist() for v,mat in mats.items()}})
        offset+=len(batch["img_path"])
def result(mats):
    return {v:{"confusion":m.tolist(),"metrics":metrics_from_confusion(m)} for v,m in mats.items()}
summary={"images":len(rows),"scope":"Diagnostic only, 178 V2 test originals shared with V1, including 141 train/32 validation/5 prior test. Each image uses one fixed prediction against two label versions; not independent generalization evidence.",
         "overall":result(totals),"by_v1_split":{role:result(mats) for role,mats in by_role.items()},
         "per_image":per_image}
(OUT/"fixed_prediction_label_comparison.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="per_image"},ensure_ascii=False))
