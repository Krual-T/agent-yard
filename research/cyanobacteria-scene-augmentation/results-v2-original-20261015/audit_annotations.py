#!/usr/bin/env python3
"""Quantify versioned annotation disagreement on all V2-test/V1 shared stems."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2
import numpy as np
import matplotlib
matplotlib.use("Agg")
from matplotlib import pyplot as plt
ROOT=Path("/home/tsk/projects/cyanobacteria_mae")
OUT=ROOT/"experiments/mae-v2-original-test-20261015"
V1=ROOT/"data/蓝藻-分割/v1/dataset"
V2=ROOT/"data/蓝藻-分割/v2/dataset"
cv2.setNumThreads(1)
rows=[json.loads(s) for s in (OUT/"performance_matrix.jsonl").read_text().splitlines()]
old_masks={p.stem:p for p in (V1/"masks").iterdir() if p.is_file()}
new_masks={p.stem:p for p in (V2/"masks_v2").iterdir() if p.is_file()}
def compare(row):
    stem=Path(row["image"]).stem
    if stem not in old_masks:return None
    a,b=cv2.imread(str(old_masks[stem]),0),cv2.imread(str(new_masks[stem]),0)
    assert a.shape==b.shape
    a,b=a>127,b>127
    return {"image":row["image"],"v1_splits":row["v1_image_splits"],"pixels":a.size,
            "changed":int(np.count_nonzero(a!=b)),"v1_foreground":int(a.sum()),"v2_foreground":int(b.sum()),
            "added_foreground":int(np.count_nonzero(b&~a)),"removed_foreground":int(np.count_nonzero(a&~b)),
            "roi_fn":row["performance"][row["selected_expert"]]["confusion"]["fn"]}
with ThreadPoolExecutor(max_workers=4) as pool:
    records=[r for r in pool.map(compare,rows) if r is not None]
assert len(records)==178
summary={"shared_test_images":len(records),"different_masks":sum(r["changed"]>0 for r in records),
         "more_than_1_percent_changed":sum(r["changed"]/r["pixels"]>.01 for r in records),
         "more_than_10_percent_changed":sum(r["changed"]/r["pixels"]>.1 for r in records),
         "aggregate_disagreement_fraction":sum(r["changed"] for r in records)/sum(r["pixels"] for r in records),
         "v1_foreground_fraction":sum(r["v1_foreground"] for r in records)/sum(r["pixels"] for r in records),
         "v2_foreground_fraction":sum(r["v2_foreground"] for r in records)/sum(r["pixels"] for r in records),
         "new_foreground_fraction":sum(r["added_foreground"] for r in records)/sum(r["pixels"] for r in records),
         "removed_foreground_fraction":sum(r["removed_foreground"] for r in records)/sum(r["pixels"] for r in records),
         "scope":"Full native-resolution masks, all 178 shared original stems in V2 test. Different annotations are observed; intended semantic correctness is not adjudicated.",
         "per_image":records}
(OUT/"annotation_audit.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({k:v for k,v in summary.items() if k!="per_image"},ensure_ascii=False))
selected=sorted(records,key=lambda r:r["changed"]/r["pixels"],reverse=True)[:3]
fig,axes=plt.subplots(3,3,figsize=(12,10))
old_images={p.stem:p for p in (V1/"images").iterdir() if p.is_file()}
for i,r in enumerate(selected):
    n=r["image"];s=Path(n).stem
    rgb=cv2.cvtColor(cv2.imread(str(V2/"images"/n)),cv2.COLOR_BGR2RGB)
    old=cv2.imread(str(old_images[s]))
    r["same_decoded_rgb"]=bool(np.array_equal(old,cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR)))
    axes[i,0].imshow(rgb);axes[i,0].set_title(n,fontsize=8)
    axes[i,1].imshow(cv2.imread(str(old_masks[s]),0),cmap="gray",vmin=0,vmax=255);axes[i,1].set_title("V1 annotation")
    axes[i,2].imshow(cv2.imread(str(new_masks[s]),0),cmap="gray",vmin=0,vmax=255);axes[i,2].set_title(f"V2 annotation / {r['changed']/r['pixels']:.1%} changed")
    for ax in axes[i]:ax.axis("off")
fig.tight_layout();fig.savefig(OUT/"annotation_comparison.png",dpi=120)
summary["visual_examples"]=selected
(OUT/"annotation_audit.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
for version,folder in (("v1",V1/"labels"),("v2",V2/"labels_v2")):
    for p in folder.iterdir():
        if p.stem==Path(selected[0]["image"]).stem and p.suffix==".json":
            d=json.loads(p.read_text())
            print(version,"label_names",sorted({str(s.get("label")) for s in d.get("shapes",[])}))
