#!/usr/bin/env python3
"""Render four deterministic score-stratified examples from unseen V2 dates."""
import json,sys
from pathlib import Path
import cv2,numpy as np,torch
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
sys.path.insert(0,str(ROOT/"src"))
from cyanobacteria_mae.train_segmentation import Config,CyanobacteriaSegDataset,TransformedSubset,build_transforms,DeepLabV3PlusMitNet,load_model_state,confusion_matrix
torch.set_num_threads(4);cv2.setNumThreads(1)
torch.backends.cudnn.benchmark=True
rows=[json.loads(s) for s in (OUT/"performance_matrix.jsonl").read_text().splitlines()]
candidates=[r for r in rows if not r["v1_date_splits"]]
chosen=[];dates=set()
for target in (.9,.65,.35,0):
    eligible=[]
    for r in candidates:
        c=r["performance"][r["selected_expert"]]["confusion"]
        fraction=(c["tp"]+c["fn"])/896**2
        if .05<fraction<.85 and r["date"] not in dates:eligible.append(r)
    r=min(eligible,key=lambda r:abs(r["performance"][r["selected_expert"]]["foreground_iou"]-target))
    chosen.append((target,r));dates.add(r["date"])
ds=CyanobacteriaSegDataset(ROOT/"data/蓝藻-分割/v2/dataset","images","masks_v2")
index={p.name:i for i,p in enumerate(ds.images)}
eval_names=(OUT/"evals/low_contrast/eval_list.txt").read_text().splitlines()
transform=build_transforms(Config(input_crop_size=896),training=False)
model=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
loaded=None;manifest=[]
folder=OUT/"visual_examples";folder.mkdir(exist_ok=True)
for order,(target,r) in enumerate(chosen,1):
    name=r["image"];expert=r["selected_expert"]
    if expert!=loaded:
        model.load_state_dict(load_model_state(ROOT/f"checkpoints/exp-20261004-v1-mechanism-{expert}/best.pt",torch.device("cuda")),strict=True)
        loaded=expert
    pos=eval_names.index(name);start=pos//2*2
    batch_names=eval_names[start:start+2]
    subset=TransformedSubset(ds,[index[n] for n in batch_names],transform)
    batch=[subset[i] for i in range(len(subset))]
    images=torch.stack([x["image"] for x in batch]).cuda()
    with torch.inference_mode(),torch.autocast("cuda",dtype=torch.float16):
        logits=model(images)
    j=pos-start;item=batch[j]
    pred=logits.argmax(1)[j].cpu().numpy()
    gt=item["mask"].numpy()
    rgb=np.clip(np.rint((item["image"].numpy().transpose(1,2,0)*np.array([.229,.224,.225])+np.array([.485,.456,.406]))*255),0,255).astype(np.uint8)
    c=confusion_matrix(logits[j:j+1],item["mask"].unsqueeze(0).cuda()).cpu().numpy().ravel()
    tn,fp,fn,tp=map(int,c);fg=tp/max(1,tp+fp+fn)
    ref=np.array([r["performance"][expert]["confusion"][k] for k in ("tn","fp","fn","tp")])
    assert abs(fg-r["performance"][expert]["foreground_iou"])<.001
    fig,axes=plt.subplots(1,3,figsize=(12,4.55),facecolor="white")
    for ax,im,title in zip(axes,(rgb,gt,pred),("Original RGB (896 ROI)","V2 annotation","MAE prediction")):
        if im.ndim==3:ax.imshow(im)
        else:ax.imshow(im,cmap="gray",vmin=0,vmax=1,interpolation="nearest")
        ax.set_title(title,fontsize=13,pad=8);ax.axis("off")
    fig.suptitle(f"{name}  |  selected: {expert}  |  foreground IoU: {100*fg:.2f}%",fontsize=12,y=.99)
    fig.text(.5,.015,"White = foreground / cyanobacterial bloom; black = background",ha="center",fontsize=10,color="#404040")
    fig.subplots_adjust(left=.01,right=.99,bottom=.06,top=.87,wspace=.025)
    path=folder/f"{order:02d}-example.png"
    fig.savefig(path,dpi=140);plt.close(fig)
    manifest.append({"image":name,"date":r["date"],"selected_expert":expert,"target_fg_iou":target,
        "saved_fg_iou":r["performance"][expert]["foreground_iou"],"replayed_fg_iou":fg,
        "replayed_confusion":[tn,fp,fn,tp],"max_count_difference":int(np.abs(c-ref).max()),"figure":path.name})
(folder/"manifest.json").write_text(json.dumps({"selection":"Exclude all V1 dates; foreground fraction between 5% and 85%; closest fgIoU to 90%,65%,35%,0%, distinct capture dates. Illustration only, not a random sample.",
 "panels":["original RGB 896 ROI","V2 annotation","MAE prediction"],"examples":manifest},ensure_ascii=False,indent=2)+"\n")
print(json.dumps(manifest,ensure_ascii=False,indent=2))
