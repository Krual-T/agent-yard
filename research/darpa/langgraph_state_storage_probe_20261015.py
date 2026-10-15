"""Run real LangGraph graphs without models or application databases."""

import asyncio
import json
import operator
from importlib.metadata import version
from typing import Annotated, TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph


class State(TypedDict, total=False):
    count: int
    log: Annotated[list[str], operator.add]
    pending_inputs: list[str]
    observed: list[str]


def snapshot_info(snapshot):
    return {
        "id": snapshot.config["configurable"]["checkpoint_id"],
        "parent": (snapshot.parent_config or {}).get("configurable", {}).get("checkpoint_id"),
        "source": snapshot.metadata.get("source"),
        "step": snapshot.metadata.get("step"),
        "values": snapshot.values,
        "next": list(snapshot.next),
    }


async def run():
    def tick(state):
        return {"count": state.get("count", 0) + 1, "log": ["tick"]}

    builder = StateGraph(State)
    builder.add_node("tick", tick)
    builder.add_edge(START, "tick")
    builder.add_edge("tick", END)
    graph = builder.compile(checkpointer=InMemorySaver())
    config = {"configurable": {"thread_id": "state-study"}}
    first = await graph.ainvoke({"pending_inputs": ["A"]}, config, durability="sync")
    first_config = (await graph.aget_state(config)).config
    second = await graph.ainvoke({}, config, durability="sync")
    other = await graph.ainvoke({}, {"configurable": {"thread_id": "other"}}, durability="sync")
    updated_config = await graph.aupdate_state(config, {"pending_inputs": [], "log": []}, as_node="tick")
    updated = (await graph.aget_state(updated_config)).values
    old = (await graph.aget_state(first_config)).values
    history = [snapshot_info(s) async for s in graph.aget_state_history(config)]
    stateless = builder.compile()
    without_saver = [await stateless.ainvoke({}), await stateless.ainvoke({})]
    assert first["count"] == 1 and second["count"] == 2 and other["count"] == 1
    assert updated["pending_inputs"] == [] and updated["log"] == ["tick", "tick"]
    assert old["pending_inputs"] == ["A"] and old["count"] == 1
    assert [s["count"] for s in without_saver] == [1, 1]

    entered = asyncio.Event()
    release = asyncio.Event()

    async def hold(state):
        entered.set()
        await release.wait()
        return {"count": 1}

    def observe(state):
        return {"observed": list(state["pending_inputs"])}

    concurrent_builder = StateGraph(State)
    concurrent_builder.add_node("hold", hold)
    concurrent_builder.add_node("observe", observe)
    concurrent_builder.add_edge(START, "hold")
    concurrent_builder.add_edge("hold", "observe")
    concurrent_builder.add_edge("observe", END)
    concurrent = concurrent_builder.compile(checkpointer=InMemorySaver())
    concurrent_config = {"configurable": {"thread_id": "running-study"}}
    task = asyncio.create_task(concurrent.ainvoke({"pending_inputs": []}, concurrent_config, durability="sync"))
    await asyncio.wait_for(entered.wait(), timeout=10)
    before = snapshot_info(await concurrent.aget_state(concurrent_config))
    external_config = await concurrent.aupdate_state(concurrent_config, {"pending_inputs": ["A"]}, as_node="hold")
    immediately_after_update = snapshot_info(await concurrent.aget_state(concurrent_config))
    release.set()
    final = await asyncio.wait_for(task, timeout=10)
    latest = snapshot_info(await concurrent.aget_state(concurrent_config))
    external_snapshot = snapshot_info(await concurrent.aget_state(external_config))
    concurrent_history = [snapshot_info(s) async for s in concurrent.aget_state_history(concurrent_config)]
    assert immediately_after_update["values"]["pending_inputs"] == ["A"]
    assert final["observed"] == [] and latest["values"]["pending_inputs"] == []
    assert external_snapshot["values"]["pending_inputs"] == ["A"]

    print(json.dumps({
        "versions": {p: version(p) for p in ["langgraph", "langgraph-checkpoint", "langgraph-checkpoint-postgres", "langchain"]},
        "state_and_history": {
            "first": first, "second_same_thread": second, "other_thread": other,
            "after_external_update": updated, "original_checkpoint": old,
            "without_checkpointer": without_saver, "history": history,
        },
        "external_update_during_execution": {
            "before_update": before, "immediately_after_update": immediately_after_update,
            "running_graph_result": final, "latest_after_run": latest,
            "external_checkpoint_still_readable": external_snapshot,
            "history": concurrent_history,
        },
    }, ensure_ascii=False, indent=2))


asyncio.run(run())
