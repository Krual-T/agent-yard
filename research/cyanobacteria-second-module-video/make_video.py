# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow==13.0.0", "edge-tts==7.3.1", "imageio-ffmpeg==0.8.0"]
# ///
"""Render a narrated, illustrative explainer. No research models are executed.

uv run --script make_video.py --output /absolute/output/path all
"""
from __future__ import annotations

import argparse
import asyncio
import bisect
import functools
import importlib.metadata
import json
import math
from pathlib import Path
import random
import subprocess
import wave

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE / "storyboard.json").read_text())
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H, FPS = 1920, 1080, 24
BG = "#091c26"
PANEL = "#102b37"
INK = "#edf5f1"
MUTED = "#a7bfc5"
GRID = "#254652"
GREEN = "#b2ee78"
CYAN = "#70d9d5"
GOLD = "#f0ce7c"
LILAC = "#c6b5f4"
FONT_FILE = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
FONT_BOLD = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
CHAPTERS = [s["kind"] for s in SPEC["scenes"]]
LAKE = [(.07,.40),(.14,.13),(.32,.10),(.45,.18),(.57,.07),(.76,.13),
        (.90,.28),(.96,.50),(.85,.78),(.70,.87),(.49,.78),(.30,.92),(.12,.75)]
STATIONS = [(.23,.34),(.68,.29),(.62,.71)]
ROUTE = [(.16,.66),(.27,.64),(.38,.57),(.48,.53),(.58,.46),(.68,.36),(.77,.34),(.75,.47)]


def clamp(x):
    return max(0.0, min(1.0, x))


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


@functools.lru_cache(maxsize=48)
def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_FILE, size)


@functools.lru_cache(maxsize=1200)
def text_tile(s, size, color, bold=False):
    f = font(size, bold)
    box = f.getbbox(s)
    im = Image.new("RGBA", (box[2] - box[0] + 8, box[3] - box[1] + 8))
    ImageDraw.Draw(im).text((4 - box[0], 4 - box[1]), s, font=f, fill=color)
    return im


def text(im, x, y, s, size=32, color=INK, bold=False, center=False):
    tile = text_tile(str(s), size, color, bold)
    if center:
        x -= (tile.width - 8) / 2
    im.paste(tile, (round(x - 4), round(y - 4)), tile)


def rr(im, box, fill=PANEL, outline=None, width=2, radius=22):
    ImageDraw.Draw(im).rounded_rectangle(box, radius, fill, outline, width)


def line(im, points, fill=CYAN, width=4):
    ImageDraw.Draw(im).line(points, fill, width, joint="curve")


def dot(im, xy, radius=8, color=CYAN, outline=None, width=2):
    x, y = xy
    ImageDraw.Draw(im).ellipse((x-radius,y-radius,x+radius,y+radius),color,outline,width)


def arrow(im, a, b, color=CYAN, width=4):
    line(im, [a,b], color,width)
    theta = math.atan2(b[1]-a[1], b[0]-a[0])
    head = [(b[0]-16*math.cos(theta+s),b[1]-16*math.sin(theta+s)) for s in (-.48,.48)]
    ImageDraw.Draw(im).polygon([b,*head],color)


def dashed(im, a, b, color=MUTED, width=3, unit=12):
    length = math.dist(a,b)
    for d in range(0, int(length), unit*2):
        f1,f2 = d/max(length,1),min(d+unit,length)/max(length,1)
        line(im,[(a[0]+(b[0]-a[0])*f1,a[1]+(b[1]-a[1])*f1),
                 (a[0]+(b[0]-a[0])*f2,a[1]+(b[1]-a[1])*f2)],color,width)


def inside(x,y):
    result = False
    j = len(LAKE)-1
    for i,(xi,yi) in enumerate(LAKE):
        xj,yj = LAKE[j]
        if (yi>y)!=(yj>y) and x < (xj-xi)*(y-yi)/(yj-yi)+xi:
            result = not result
        j=i
    return result


def xy(uv,box):
    return box[0]+uv[0]*(box[2]-box[0]),box[1]+uv[1]*(box[3]-box[1])


def lake_field(u,v,year=0):
    a = math.exp(-((u-(.73-.05*year))**2/.024 + (v-(.32+.02*year))**2/.028))
    b = .64*math.exp(-((u-.25)**2/.020+(v-(.43+.06*year))**2/.03))
    c = .45*math.exp(-((u-(.53+.03*year))**2/.035+(v-.73)**2/.025))
    return clamp(.07+.83*max(a,b,c))


def field_color(v):
    low=(27,78,94)
    high=(178,238,120)
    return tuple(round(a+(b-a)*v) for a,b in zip(low,high))


@functools.lru_cache(maxsize=12)
def map_image(width,height,year=0,dark=False):
    im=Image.new("RGB",(width,height),PANEL)
    dr=ImageDraw.Draw(im)
    for row in range(25):
        for col in range(45):
            u,v=(col+.5)/45,(row+.5)/25
            if inside(u,v):
                c = "#183d4b" if dark else field_color(lake_field(u,v,year))
                dr.rectangle((col*width/45,row*height/25,(col+1)*width/45,(row+1)*height/25),c)
    lake_outline=[(u*width,v*height) for u,v in LAKE]
    dr.line([*lake_outline,lake_outline[0]],fill="#659ba5",width=3,joint="curve")
    return im


def draw_map(im, box, year=0, dark=False):
    im.paste(map_image(round(box[2]-box[0]),round(box[3]-box[1]),year,dark),(round(box[0]),round(box[1])))


def card_text(im, header, rows, y=352, color=CYAN):
    text(im,1272,y,header,29,color)
    for i,s in enumerate(rows):
        text(im,1272,y+51+48*i,s,35)


HEADERS = {
    "intro":("同一座湖，可以研究四件事","先看场景，再看模型的输入和输出"),
    "vertical":("只测三个深度，补出水下分布","给它：少量深度读数    →    拿到：整条垂向曲线"),
    "stations":("三个监测站，应该建在哪里？","给它：历史水华地图    →    拿到：三个固定站点"),
    "route":("航程有限，巡检船下一步去哪？","给它：已测读数与航程    →    拿到：逐步更新的路线"),
    "agent":("让智能体动手算，再拿证据回答","给它：地图、范围与问题    →    拿到：数值答案与证据"),
    "end":("先选你想交付的结果","水下分布 / 监测点位 / 巡检路线 / 定量问答")
}
SOURCES = {
    "intro":"动画与数字用于解释任务；没有运行研究模型。",
    "vertical":"数据：Greifen湖高频剖面，已有多深度藻蓝蛋白读数；任务划分需制定。",
    "stations":"数据：CyAN历史空间产品；固定布点的评测协议需要构造。",
    "route":"可借环境：CAtNIPP；蓝藻回放场景、船测尺度与成本需要适配。",
    "agent":"可借基准：SQuID；蓝藻问题可用已有掩膜和空间信息生成。",
    "end":"四个方向均为选题候选；本片展示任务机制与需要交付的结果。"
}


@functools.lru_cache(maxsize=6)
def background(kind):
    im=Image.new("RGB",(W,H),BG)
    text(im,96,56,"蓝藻 · 第二模块",29,MUTED)
    text(im,1824,56,"",29)
    rr(im,(1472,42,1824,94),"#17323e",radius=26)
    text(im,1648,55,"场景与数值为示意",27,MUTED,center=True)
    title,subtitle=HEADERS[kind]
    text(im,96,134,title,62,INK,True)
    text(im,96,232,subtitle,31,MUTED)
    if kind not in ("end",):
        rr(im,(96,306,1196,820))
        rr(im,(1230,306,1824,820))
    text(im,96,855,SOURCES[kind],27,MUTED)
    rr(im,(80,918,1840,1027),"#06151e",radius=18)
    line(im,[(96,1047),(1824,1047)],GRID,4)
    return im


def draw_intro(im,stage,p):
    box=(125,333,1155,775)
    draw_map(im,box)
    markers=[(.26,.48),(.57,.23),(.55,.68),(.80,.46)]
    labels=["水下分布","监测点位","巡检路线","定量问答"]
    for i,(uv,label) in enumerate(zip(markers,labels)):
        x,y=xy(uv,box)
        dot(im,(x,y),22,[CYAN,GREEN,GOLD,LILAC][i],BG,4)
        text(im,x,y-15,str(i+1),28,BG,True,center=True)
        text(im,x,y+35,label,30,INK,center=True)
    for i,label in enumerate(labels):
        y=351+i*104
        text(im,1275,y,str(i+1).zfill(2),30,[CYAN,GREEN,GOLD,LILAC][i],True)
        text(im,1350,y,label,39)
        if stage==1:
            arrow(im,(1278,y+65),(1745,y+65),[CYAN,GREEN,GOLD,LILAC][i],3)


def profile(depth,pred=False):
    peak=7.7 if pred else 8.15
    return .12+.71*math.exp(-(depth-peak)**2/8)+.05*math.exp(-(depth-2.3)**2/2)


def draw_vertical(im,stage,p):
    tank=(214,395,490,749)
    rr(im,tank,"#164454",radius=10)
    text(im,350,340,"水柱",33,INK,center=True)
    text(im,850,340,"浓度—深度曲线",33,INK,center=True)
    chart=(704,399,1135,749)
    for depth in (0,4,8,12,16):
        y=tank[1]+depth/16*(tank[3]-tank[1])
        text(im,174,y-12,f"{depth} m",25,MUTED,center=True)
        line(im,[(tank[0],y),(tank[2],y)],"#286173",2)
        line(im,[(chart[0],y),(chart[2],y)],GRID,2)
    text(im,704,773,"低",25,MUTED)
    text(im,1090,773,"高",25,MUTED)
    text(im,906,773,"相对浓度",25,MUTED,center=True)
    for depth in (1,5,14):
        y=tank[1]+depth/16*(tank[3]-tank[1])
        dot(im,(350,y),12,CYAN,INK,2)
        text(im,405,y-14,f"{depth} m",25,CYAN)
        dot(im,(chart[0]+profile(depth)*(chart[2]-chart[0]),y),10,CYAN,INK,2)
    if stage>=2:
        progress=ease(p*1.6) if stage==2 else 1
        points=[(chart[0]+profile(i/10,True)*(chart[2]-chart[0]),chart[1]+i/160*(chart[3]-chart[1])) for i in range(161)]
        upto=max(2,int(len(points)*progress))
        line(im,points[:upto],GREEN,6)
        arrow(im,(517,550),(652,550),CYAN,5)
        text(im,584,484,"补全",30,CYAN,center=True)
        if progress>.55:
            y=tank[1]+8/16*(tank[3]-tank[1])
            rr(im,(231,y-23,474,y+23),"#88bf69",radius=10)
            text(im,350,y-15,"峰值层 ≈ 8 m",28,BG,True,center=True)
    if stage==3:
        for depth in range(1,16):
            y=chart[1]+depth/16*(chart[3]-chart[1])
            dot(im,(chart[0]+profile(depth)*(chart[2]-chart[0]),y),5,GOLD)
        text(im,704,369,"● 隐藏后拿来核对的读数",25,GOLD)
    card_text(im,"你给它",["3个深度的传感器读数","＋历史完整剖面"])
    card_text(im,"你拿到",["整条浓度—深度曲线","峰值在哪一层"],y=553,color=GREEN)
    text(im,1272,744,"指标：藻蓝蛋白，是蓝藻代理量",26,MUTED)


def draw_stations(im,stage,p):
    box=(137,361,1155,769)
    draw_map(im,box,1 if stage>=3 else 0)
    text(im,150,325,"未见年份：位置保持固定" if stage>=3 else "从多年历史地图选择位置",28,MUTED)
    for row in range(1,5):
        for col in range(1,9):
            u,v=col/10,row/6
            if inside(u,v):
                dot(im,xy((u,v),box),4,"#91bbc2")
    n=0 if stage<2 else (min(3,int(ease(p)*3.2)+1) if stage==2 else 3)
    for i,uv in enumerate(STATIONS[:n]):
        pos=xy(uv,box)
        dot(im,pos,45,None,GREEN,2)
        dot(im,pos,15,GREEN,BG,4)
        text(im,pos[0],pos[1]-50,chr(65+i),32,INK,True,center=True)
    card_text(im,"你给它",["多年水华地图","经费只够建 3 个站"])
    card_text(im,"你拿到",["A / B / C 三个固定点位"],y=553,color=GREEN)
    if stage>=3:
        rr(im,(1264,668,1789,787),"#1a3e41",radius=14)
        text(im,1285,688,"换一年再检查",32,GREEN)
        text(im,1285,739,"三个点能代表多少整湖信息？",27,INK)
    else:
        text(im,1272,703,"目标：有限站点反映整湖变化",28,MUTED)
        text(im,1272,755,"输出：位置固定，长期观测",28,MUTED)


def route_state(stage,p):
    if stage==0:
        return 0.0
    if stage==1:
        return ease(p)*2.4
    if stage==2:
        return 2.4+ease(p)*4.6
    return 7.0


def draw_route(im,stage,p):
    box=(137,361,1155,769)
    width,height=round(box[2]-box[0]),round(box[3]-box[1])
    state=route_state(stage,p)
    idx=min(6,int(state))
    frac=state-idx
    if state>=7:
        idx,frac=6,1
    a,b=ROUTE[idx],ROUTE[idx+1]
    uv=(a[0]+(b[0]-a[0])*frac,a[1]+(b[1]-a[1])*frac)
    mask=Image.new("L",(width,height))
    md=ImageDraw.Draw(mask)
    seen=list(ROUTE[:int(state)+1])
    if state>0:
        seen.append(uv)
    for u,v in seen:
        x,y=u*width,v*height
        md.ellipse((x-85,y-73,x+85,y+73),fill=185)
    field=map_image(width,height).copy()
    hidden=map_image(width,height,dark=True)
    mixed=Image.composite(field,hidden,mask)
    im.paste(mixed,(round(box[0]),round(box[1])))
    text(im,150,325,"彩色圈：采样附近的估计",28,MUTED)
    trace=[xy(u,box) for u in ROUTE[:int(state)+1]]+[xy(uv,box)]
    if len(trace)>1:
        line(im,trace,GOLD,5)
    for point in ROUTE[:int(state)+1]:
        dot(im,xy(point,box),7,GOLD,BG,2)
    pos=xy(uv,box)
    if stage in (1,2) and state<6.9:
        dashed(im,pos,xy(ROUTE[min(7,int(state)+1)],box),GOLD,4)
    theta=math.atan2((b[1]-a[1])*height,(b[0]-a[0])*width)
    vertices=[(pos[0]+26*math.cos(theta+s),pos[1]+26*math.sin(theta+s)) for s in (0,2.45,-2.45)]
    ImageDraw.Draw(im).polygon(vertices,INK)
    dot(im,pos,34,None,GOLD,2)
    card_text(im,"你给它",["当前位置、已经测到的值","剩余航程预算"])
    text(im,1272,547,"航程预算（示意）",28,GOLD)
    rr(im,(1272,593,1770,610),GRID,radius=8)
    remaining=.94-.69*state/7
    rr(im,(1272,593,1272+498*remaining,610),GOLD,radius=8)
    card_text(im,"你拿到",["下一航点与更新后的路线"],y=654,color=GOLD)
    text(im,1272,757,"比较：同航程的热点发现与估计误差",25,MUTED)


@functools.lru_cache(maxsize=3)
def qa_cells(day):
    eligible=[]
    for row in range(15):
        for col in range(20):
            u,v=(col+.5)/20,(row+.5)/15
            dist=math.hypot((u-.60)*2000,(v-.50)*1500)
            if inside(u,v) and dist<=500:
                eligible.append((col,row))
    eligible.sort(key=lambda a:((a[0]+.5)/20-.70)**2+((a[1]+.5)/15-.40)**2)
    return frozenset(eligible[:[16,24,19][day]])


def draw_qa_map(im,box,day,show_circle,show_count):
    dr=ImageDraw.Draw(im)
    width,height=box[2]-box[0],box[3]-box[1]
    cells=qa_cells(day)
    for row in range(15):
        for col in range(20):
            u,v=(col+.5)/20,(row+.5)/15
            if inside(u,v):
                c=GREEN if (col,row) in cells else "#205365"
                dr.rectangle((box[0]+col*width/20,box[1]+row*height/15,
                              box[0]+(col+1)*width/20-1,box[1]+(row+1)*height/15-1),c)
    outline=[xy(uv,box) for uv in LAKE]
    line(im,[*outline,outline[0]],"#659ba5",2)
    center=xy((.60,.50),box)
    dot(im,center,5,INK,BG,2)
    if show_circle:
        radius=width/4
        dr.ellipse((center[0]-radius,center[1]-radius,center[0]+radius,center[1]+radius),outline=INK,width=3)
    text(im,(box[0]+box[2])/2,box[1]-48,f"第{day+1}天",31,INK,center=True)
    if show_count:
        text(im,(box[0]+box[2])/2,box[3]+28,f"{len(cells)}像元 · {len(cells)*.01:.2f} km²",28,GREEN if day==1 else INK,center=True)


def draw_agent(im,stage,p):
    text(im,152,336,"取水口周围500 m，哪一天水华面积最大？",35,INK)
    for day in range(3):
        x=148+day*343
        draw_qa_map(im,(x,468,x+313,703),day,stage>=1,stage>=3 or (stage==2 and p>.53))
    if stage>=3:
        rr(im,(482,413,805,776),None,GREEN,3,16)
    text(im,160,786,"像元：100 m × 100 m；白圈：500 m范围（均为示意）",24,MUTED)
    text(im,1272,345,"智能体执行的步骤",30,LILAC)
    steps=["1  定位取水口","2  裁出500 m范围","3  统计水华像元","4  比较三天面积"]
    active=0 if stage<2 else (min(3,int(p*4)) if stage==2 else 3)
    for i,s in enumerate(steps):
        y=401+i*65
        rr(im,(1260,y-10,1790,y+43),"#263951" if i==active else PANEL,radius=12)
        text(im,1280,y,s,31,LILAC if i==active else MUTED)
    if stage>=3:
        rr(im,(1260,682,1790,792),"#244143",GREEN,1,14)
        text(im,1282,699,"答案：第2天",35,GREEN,True)
        text(im,1282,748,"0.24 km² ＋ 对应影像",30,INK)


def draw_end(im,stage,p):
    cards=[("01","水下分布","少量深度读数 → 整条曲线",CYAN),
           ("02","监测点位","历史水华地图 → 固定点位",GREEN),
           ("03","巡检路线","已测读数与航程 → 下一航点",GOLD),
           ("04","定量问答","地图与问题 → 答案和证据",LILAC)]
    for i,(num,title,detail,color) in enumerate(cards):
        x=96+(i%2)*882
        y=313+(i//2)*246
        rr(im,(x,y,x+846,y+212),PANEL)
        text(im,x+34,y+32,num,31,color,True)
        text(im,x+117,y+28,title,46,INK,True)
        text(im,x+36,y+122,detail,33,MUTED)
    if stage==1:
        text(im,960,809,"偏水利：01 / 02     连续决策：03     CV＋Agent：04",31,INK,center=True)


DRAWERS={"intro":draw_intro,"vertical":draw_vertical,"stations":draw_stations,
         "route":draw_route,"agent":draw_agent,"end":draw_end}


@functools.lru_cache(maxsize=64)
def caption_lines(s):
    result=[]
    current=""
    for c in s:
        if font(38).getlength(current+c)>1630:
            result.append(current)
            current=c
        else:
            current+=c
    if current:
        result.append(current)
    return result


def render_frame(kind,stage,p,narration="",global_progress=0):
    im=background(kind).copy()
    DRAWERS[kind](im,stage,p)
    captions=caption_lines(narration)
    for i,s in enumerate(captions):
        y=958 if len(captions)==1 else 937+i*48
        text(im,960,y,s,38,INK,center=True)
    if global_progress>0:
        line(im,[(96,1047),(96+1728*global_progress,1047)],GREEN,4)
    return im


def run(args):
    return subprocess.run([FFMPEG,"-hide_banner","-loglevel","error",*args],check=True)


async def narrate(out):
    import edge_tts
    audio=out/"audio"
    audio.mkdir(parents=True,exist_ok=True)
    tasks=[]
    semaphore=asyncio.Semaphore(3)

    async def make_one(number,words):
        mp3=audio/f"{number:02d}.mp3"
        if mp3.exists() and mp3.stat().st_size>1000:
            return
        async with semaphore:
            for attempt in range(3):
                try:
                    await asyncio.wait_for(edge_tts.Communicate(words,SPEC["voice"],rate=SPEC["rate"]).save(str(mp3)),timeout=45)
                    print(f"voice {number:02d} ready",flush=True)
                    return
                except Exception:
                    if attempt==2:
                        raise
                    await asyncio.sleep(1+attempt)
    number=0
    for scene in SPEC["scenes"]:
        for words in scene["segments"]:
            tasks.append(make_one(number,words))
            number+=1
    await asyncio.gather(*tasks)
    timeline=[]
    total=0
    number=0
    with wave.open(str(out/"narration.wav"),"wb") as combined:
        combined.setnchannels(1)
        combined.setsampwidth(2)
        combined.setframerate(24000)
        for scene in SPEC["scenes"]:
            for stage,words in enumerate(scene["segments"]):
                target=audio/f"{number:02d}.wav"
                padding=2.7 if number==len(tasks)-1 else .50
                run(["-y","-i",str(audio/f"{number:02d}.mp3"),"-af",f"apad=pad_dur={padding}","-ac","1","-ar","24000",str(target)])
                with wave.open(str(target),"rb") as w:
                    duration=w.getnframes()/w.getframerate()
                    combined.writeframes(w.readframes(w.getnframes()))
                timeline.append({"scene":scene["kind"],"title":scene["title"],"stage":stage,"text":words,
                                 "start":total,"end":total+duration,"duration":duration})
                total+=duration
                number+=1
    (out/"timing.json").write_text(json.dumps({"duration":total,"segments":timeline},ensure_ascii=False,indent=2))
    def stamp(seconds):
        ms=round(seconds*1000)
        return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
    srt="\n\n".join(f"{i+1}\n{stamp(t['start'])} --> {stamp(t['end'])}\n"+"\n".join(caption_lines(t["text"])) for i,t in enumerate(timeline))+"\n"
    (out/"subtitles.srt").write_text(srt)
    (out/"narration.txt").write_text("\n\n".join(s["title"]+"\n"+"\n".join(s["segments"]) for s in SPEC["scenes"])+"\n")
    print(f"Narration: {total:.2f} seconds",flush=True)


def previews(out):
    target=out/"preview"
    target.mkdir(exist_ok=True)
    for scene in SPEC["scenes"]:
        kind=scene["kind"]
        for stage in sorted({0,min(2,len(scene["segments"])-1),len(scene["segments"])-1}):
            render_frame(kind,stage,.85,scene["segments"][stage],.5).save(target/f"{kind}-{stage}.jpg",quality=91)
    render_frame("intro",0,1,"四个具体任务 · 中文讲解",0).save(out/"poster.jpg",quality=94)
    print("Preview frames ready",flush=True)


def render(out):
    timing=json.loads((out/"timing.json").read_text())
    segments=timing["segments"]
    total=timing["duration"]
    chapters=[]
    for scene in SPEC["scenes"]:
        spans=[x for x in segments if x["scene"]==scene["kind"]]
        chapters.append({"title":scene["title"],"start":spans[0]["start"],"end":spans[-1]["end"]})
    metadata=";FFMETADATA1\ntitle="+SPEC["title"]+"\n"
    for c in chapters:
        metadata+=f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={round(c['start']*1000)}\nEND={round(c['end']*1000)}\ntitle={c['title']}\n"
    (out/"chapters.ffmeta").write_text(metadata)
    (out/"chapters.json").write_text(json.dumps(chapters,ensure_ascii=False,indent=2))
    target=out/"蓝藻第二模块-四个具体任务.mp4"
    cmd=[FFMPEG,"-y","-hide_banner","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24",
         "-s",f"{W}x{H}","-r",str(FPS),"-i","pipe:0","-i",str(out/"narration.wav"),
         "-i",str(out/"chapters.ffmeta"),"-map","0:v","-map","1:a","-map_metadata","2","-map_chapters","2",
         "-c:v","libx264","-preset","veryfast","-crf","21","-pix_fmt","yuv420p","-threads","4",
         "-c:a","aac","-b:a","128k","-af","loudnorm=I=-16:TP=-1.5:LRA=11","-ar","48000","-ac","2","-shortest",
         "-movflags","+faststart",str(target)]
    starts=[s["start"] for s in segments]
    process=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    count=math.ceil(total*FPS)
    last=-1
    try:
        for n in range(count):
            t=n/FPS
            idx=max(0,bisect.bisect_right(starts,t)-1)
            entry=segments[idx]
            if idx!=last:
                print(f"render {idx+1}/{len(segments)} {entry['scene']} @ {t:.1f}s",flush=True)
                last=idx
            p=clamp((t-entry["start"])/max(.1,entry["duration"]-.45))
            frame=render_frame(entry["scene"],entry["stage"],p,entry["text"],t/total)
            process.stdin.write(frame.tobytes())
    finally:
        process.stdin.close()
        code=process.wait()
    if code:
        raise RuntimeError(f"ffmpeg failed: {code}")
    environment={"python_packages":{p:importlib.metadata.version(p) for p in ("Pillow","edge-tts","imageio-ffmpeg")},
                 "duration_seconds":total,"resolution":[W,H],"fps":FPS,"voice":SPEC["voice"],
                 "note":"Procedural illustrations; no research-model results; synthesized voice not auditioned by the agent."}
    (out/"build-info.json").write_text(json.dumps(environment,ensure_ascii=False,indent=2))
    chapter_buttons="".join(f'<button onclick="v.currentTime={c["start"]:.3f};v.play()">{c["title"]}</button>' for c in chapters)
    html='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>蓝藻第二模块 · 四个具体任务</title><style>body{margin:0;background:#091c26;color:#edf5f1;font:16px system-ui,sans-serif}main{max-width:1180px;margin:36px auto;padding:0 24px}h1{font-size:26px}p{color:#a7bfc5}video{width:100%;border-radius:14px;background:#000}nav{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}button{background:#173641;border:1px solid #456470;border-radius:8px;color:#edf5f1;padding:12px 16px;cursor:pointer}a{color:#b2ee78}small{display:block;line-height:1.7;color:#a7bfc5;margin-top:20px}</style><main><h1>蓝藻第二模块：四个具体任务</h1><p>同一座湖，四种不同的输入与研究结果。中文配音 · 字幕 · 可跳章节</p><video id="v" controls preload="metadata" poster="poster.jpg"><source src="蓝藻第二模块-四个具体任务.mp4" type="video/mp4"></video><nav>'''+chapter_buttons+'''</nav><small>场景、曲线、地图和数值均为任务示意，没有运行研究模型。数据来源及边界见源文件 README；配音为合成语音，制作环境未能人工试听。</small><p><a href="蓝藻第二模块-四个具体任务.mp4" download>下载 MP4</a> · <a href="subtitles.srt" download>下载字幕</a></p></main></html>'''
    (out/"观看视频.html").write_text(html)
    print(f"Video ready: {target} ({target.stat().st_size/1e6:.1f} MB)",flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    parser.add_argument("step",choices=("narrate","preview","render","all"))
    args=parser.parse_args()
    out=args.output.resolve()
    out.mkdir(parents=True,exist_ok=True)
    if args.step in ("narrate","all"):
        asyncio.run(narrate(out))
    if args.step in ("preview","all"):
        previews(out)
    if args.step in ("render","all"):
        render(out)


if __name__=="__main__":
    main()
