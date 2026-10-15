#!/usr/bin/env python3
"""Render aligned RGB/GT/MAE/legacy/error overlays for the four existing examples."""
import csv,json,sys
from pathlib import Path
import cv2,numpy as np,torch
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt, font_manager
from matplotlib.patches import Patch
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
DEST=OUT/"overlay_examples";DEST.mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/"src"))
from cyanobacteria_mae.train_segmentation import Config,CyanobacteriaSegDataset,TransformedSubset,build_transforms,DeepLabV3PlusMitNet,load_model_state,confusion_matrix
font_manager.fontManager.addfont("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc")
plt.rcParams.update({"font.family":font_manager.FontProperties(fname="/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc").get_name(),"axes.unicode_minus":False})
torch.set_num_threads(4);cv2.setNumThreads(1);torch.backends.cudnn.benchmark=True
examples=json.loads((OUT/"visual_examples/manifest.json").read_text())["examples"]
ds=CyanobacteriaSegDataset(ROOT/"data/蓝藻-分割/v2/dataset","images","masks_v2")
index={p.name:i for i,p in enumerate(ds.images)}
eval_names=(OUT/"evals/low_contrast/eval_list.txt").read_text().splitlines()
transform=build_transforms(Config(input_crop_size=896),training=False)
legacy_path=ROOT/"checkpoints/refine-v2/best.pt"
legacy_payload=torch.load(legacy_path,map_location="cpu",weights_only=False)
assert legacy_payload["config"]["encoder_name"]=="mit_b3"
assert legacy_payload["config"]["input_crop_size"]==896
legacy_epoch=legacy_payload["epoch"];del legacy_payload
with (ROOT/"docs/analysis/v2-group-s42-legacy-exploration/test/per_image_metrics.csv").open() as f:
    historical={r["image"]:r for r in csv.DictReader(f)}
legacy=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
legacy.load_state_dict(load_model_state(legacy_path,torch.device("cuda")),strict=True)
mae=DeepLabV3PlusMitNet("mit_b3",encoder_weights=None).cuda().eval()
loaded=None;records=[]
CYAN=np.array([0,190,255],dtype=np.float32)
ORANGE=np.array([255,145,0],dtype=np.float32)
MAGENTA=np.array([239,38,158],dtype=np.float32)
def paint(rgb,mask,color,alpha):
    output=rgb.astype(np.float32).copy()
    output[mask]=(1-alpha)*output[mask]+alpha*color
    return np.rint(output).clip(0,255).astype(np.uint8)
def overlay(rgb,mask):
    output=paint(rgb,mask,CYAN,.34)
    edge=mask & ~cv2.erode(mask.astype(np.uint8),np.ones((3,3),np.uint8),borderType=cv2.BORDER_CONSTANT,borderValue=0).astype(bool)
    output[edge]=CYAN.astype(np.uint8)
    return output
def get_metrics(logits,gt,j):
    c=confusion_matrix(logits[j:j+1],gt.unsqueeze(0).cuda()).cpu().numpy().ravel()
    tn,fp,fn,tp=map(int,c);fg=tp/max(1,tp+fp+fn);bg=tn/max(1,tn+fp+fn)
    return {"confusion":[tn,fp,fn,tp],"foreground_iou":fg,"background_iou":bg,"miou":(fg+bg)/2}
for number,e in enumerate(examples,1):
    name=e["image"];expert=e["selected_expert"]
    if expert!=loaded:
        mae.load_state_dict(load_model_state(ROOT/f"checkpoints/exp-20261004-v1-mechanism-{expert}/best.pt",torch.device("cuda")),strict=True)
        loaded=expert
    pos=eval_names.index(name);start=pos//2*2
    names=eval_names[start:start+2]
    subset=TransformedSubset(ds,[index[n] for n in names],transform)
    batch=[subset[i] for i in range(len(subset))];j=pos-start
    tensor=torch.stack([r["image"] for r in batch]).cuda()
    with torch.inference_mode(),torch.autocast("cuda",dtype=torch.float16):
        mae_logits=mae(tensor);old_logits=legacy(tensor)
    item=batch[j];gt=item["mask"].numpy().astype(bool)
    pred=mae_logits.argmax(1)[j].cpu().numpy().astype(bool)
    old=old_logits.argmax(1)[j].cpu().numpy().astype(bool)
    rgb=np.clip(np.rint((item["image"].numpy().transpose(1,2,0)*np.array([.229,.224,.225])+np.array([.485,.456,.406]))*255),0,255).astype(np.uint8)
    m=get_metrics(mae_logits,item["mask"],j);o=get_metrics(old_logits,item["mask"],j)
    assert abs(m["foreground_iou"]-e["saved_fg_iou"])<.001
    errors=paint(rgb,gt&pred,CYAN,.25)
    errors=paint(errors,gt&~pred,ORANGE,.68)
    errors=paint(errors,~gt&pred,MAGENTA,.8)
    assert int(np.sum(gt&~pred))==m["confusion"][2]
    assert int(np.sum(~gt&pred))==m["confusion"][1]
    images=[rgb,overlay(rgb,gt),overlay(rgb,pred),overlay(rgb,old),errors]
    titles=["① 原图（896 中心区域）","② V2 真值叠加",f"③ MAE 叠加｜前景 IoU {100*m['foreground_iou']:.2f}%",f"④ 旧 V2 模型叠加｜前景 IoU {100*o['foreground_iou']:.2f}%","⑤ MAE 与真值的差异"]
    for k,im in enumerate(images,1):
        cv2.imwrite(str(DEST/f"{number:02d}-panel-{k}.png"),cv2.cvtColor(im,cv2.COLOR_RGB2BGR))
    # Two rows keep the regions readable in a chat window while retaining five panels.
    fig=plt.figure(figsize=(15,10.6),facecolor="white")
    grid=fig.add_gridspec(2,6,left=.012,right=.988,bottom=.095,top=.925,wspace=.10,hspace=.20)
    locations=[grid[0,0:2],grid[0,2:4],grid[0,4:6],grid[1,1:3],grid[1,3:5]]
    for position,im,title in zip(locations,images,titles):
        ax=fig.add_subplot(position);ax.imshow(im);ax.set_title(title,fontsize=13,pad=8);ax.axis("off")
    fig.suptitle(f"样本 {number}  ·  {name}",fontsize=16,y=.985)
    handles=[Patch(facecolor=CYAN/255,label="青色：前景；误差图中为正确检出"),
             Patch(facecolor=ORANGE/255,label="橙色：漏检（真值有、MAE 无）"),
             Patch(facecolor=MAGENTA/255,label="紫红：误检（真值无、MAE 有）")]
    fig.legend(handles=handles,loc="lower center",bbox_to_anchor=(.5,.037),ncol=3,frameon=False,fontsize=11)
    fig.text(.5,.016,"旧模型 refine-v2 已在 V2 上训练；这里只比较实际效果，不代表独立泛化成绩。",ha="center",fontsize=10,color="#555555")
    fig.savefig(DEST/f"{number:02d}-five-panel.png",dpi=140);plt.close(fig)
    # Also provide a horizontal strip for wide-screen inspection or slides.
    fig,axes=plt.subplots(1,5,figsize=(22,5.1),facecolor="white")
    for ax,im,title in zip(axes,images,titles):
        ax.imshow(im);ax.set_title(title,fontsize=12,pad=8);ax.axis("off")
    fig.subplots_adjust(left=.005,right=.995,top=.85,bottom=.14,wspace=.025)
    fig.suptitle(name,fontsize=14,y=.99)
    fig.legend(handles=handles,loc="lower center",bbox_to_anchor=(.5,.005),ncol=3,frameon=False,fontsize=11)
    fig.savefig(DEST/f"{number:02d}-horizontal.png",dpi=140);plt.close(fig)
    np.savez_compressed(DEST/f"{number:02d}-masks.npz",gt=gt,mae=pred,legacy=old)
    records.append({"image":name,"selected_expert":expert,"mae":m,"legacy":o,
                    "historical_legacy_fg_iou":float(historical[name]["foreground_iou"]),
                    "figure":f"{number:02d}-five-panel.png","horizontal":f"{number:02d}-horizontal.png"})
manifest={"legacy_checkpoint":str(legacy_path),"legacy_epoch":legacy_epoch,
          "legacy_scope":"Trained with V2 random image-level split; has seen V2 dates/images. Visual comparison only; not a held-out generalization comparison.",
          "preprocessing":"All panels share the exact same V2 image, SmallestMaxSize896 + CenterCrop896, same GT. Model images normalized by ImageNet mean/std, FP16 batch2.",
          "overlay":"Cyan foreground fill alpha .34, 1-pixel inner contour. Error map: TP cyan .25; FN orange .68; FP magenta .80; TN retains original RGB.",
          "selection":"The same four examples confirmed by the user; no reselection after observing legacy predictions.","examples":records}
(DEST/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(records,ensure_ascii=False,indent=2))
