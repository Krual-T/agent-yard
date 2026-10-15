import argparse
import asyncio
import json
import re
import shlex
import subprocess
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path


KB = "3b310c70-d348-4d11-ad19-830b988f7004"
PATTERNS = {
    "assistant_person": r"\b(?:I\s+(?:can|cannot|can't|could|do|don|am|will|would|need|have)|I['’](?:m|ve|ll|d)|my\s+(?:access|ability)|for me to summarize|as an AI)\b|我(?:无法|不能|没有|未|需要|可以|能|会|将|目前|暂|不|尚)",
    "request_source": r"\b(?:please|kindly)\s+(?:provide|paste|upload|share|send)|\b(?:if|once|when) you (?:provide|paste|upload|share|send)|\b(?:could|can) you (?:provide|paste|upload|share|send)|请.{0,30}(?:提供|粘贴|上传|发送|补充)|(?:提供|粘贴|上传).{0,30}(?:后|即可).{0,30}(?:摘要|总结|概括)",
    "meta_dialogue": r"\b(?:the user|your (?:message|request|input)|you['’]ve (?:asked|shared|provided|sent)|you (?:asked|provided)|would you like|happy to help|intended to provide|let me know|I should|the assistant|system prompt)\b|(?:用户(?:要求|请求|提供|希望)|你(?:提供|发来|发送|需要|希望)|您(?:提供|发送|需要)|系统提示|作为.{0,12}(?:助手|模型))",
    "missing_content": r"\b(?:unable to|cannot|can't|not able to)\s+(?:access|open|read|view|summariz|provide)|\b(?:no|missing|empty|blank|insufficient) (?:source|content|input|text|document|material|information)|\b(?:source|content|input|text|document|material) (?:is |was |has )?(?:missing|blank|empty|not (?:provided|included|available))|(?:无法|不能|未能).{0,25}(?:访问|读取|查看|生成摘要|撰写摘要|总结)|(?:未提供|未收到|缺少|没有).{0,20}(?:原文|原始材料|源文本|正文内容|可供总结)|(?:乱码|不可读)",
    "speculation": r"\b(?:presumably|probably refers|likely (?:stands|refers)|general knowledge|assuming that|typically refers)\b|\?\)|(?:猜测|推测|可能是指|通常是指|根据常识)",
}


def signals(row):
    found = []
    for field in ("original", "chinese"):
        value = row.get(field) or ""
        for name, pattern in PATTERNS.items():
            for match in list(re.finditer(pattern, value, flags=re.I))[:3]:
                found.append({"field": field, "rule": name,
                              "excerpt": value[max(0, match.start()-60):match.end()+160]})
    return found


async def remote_main(payload):
    import httpx
    from sqlalchemy import text
    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
    from app.core.settings import load_settings
    from app.modules.knowledge.core.runtime import configure_knowledge_storage
    from app.modules.knowledge.storage.storage_resolver import build_system_knowledge_storage
    from app.modules.knowledge.model_factory.model_runtime import (
        embed_for_knowledge, embedding_identity, load_embedding_model,
    )

    settings = load_settings()
    configure_knowledge_storage(build_system_knowledge_storage(settings.knowledge, settings.paths.knowledge),
                                settings=settings.knowledge)
    engine = create_async_engine(settings.database.resolved_sqlalchemy_async_url)
    try:
        async with async_sessionmaker(engine)() as db:
            await db.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY"))
            rows = (await db.execute(text("""
                SELECT d.id, d.title, d.metadata->>'document_type' AS document_type,
                       c.id AS summary_chunk_id, c.content AS original,
                       c.metadata->'summary_zh'->>'content' AS chinese
                FROM knowledges d JOIN chunks c ON c.knowledge_id = d.id
                WHERE d.knowledge_base_id = :kb AND d.deleted_at IS NULL
                  AND d.enable_status = 'enabled' AND d.parse_status = 'completed'
                  AND c.deleted_at IS NULL AND c.is_enabled = true AND c.chunk_type = 'summary'
            """), {"kb": KB})).mappings().all()
            records = {str(row["id"]): {**dict(row), "id": str(row["id"]),
                       "summary_chunk_id": str(row["summary_chunk_id"])} for row in rows}
            assert len(records) == len(rows), "存在重复 summary，需按 chunk 核查"
            excluded = set(payload["excluded_ids"])
            assert excluded <= records.keys(), "已知集合与当前活动文档不一致"
            remaining = set(records) - excluded
            for key, row in records.items():
                row["known_issue"] = key in excluded
                row["signals"] = signals(row)
                row["matches"] = []
            queries = payload["queries"]
            model = await load_embedding_model()
            vectors = await embed_for_knowledge(model, [item["query"] for item in queries])
            cfg = settings.knowledge
            auth = (cfg.elasticsearch_username.get_secret_value(), cfg.elasticsearch_password.get_secret_value())
            filters = {"bool": {"filter": [
                {"term": {"knowledge_base_id": KB}}, {"term": {"source_type": "document"}},
                {"term": {"chunk_type": "summary"}}, {"term": {"is_enabled": True}},
                {"term": {"embedding_identity": embedding_identity(model)}}],
                "must_not": [{"term": {"document_enabled": False}},
                             {"terms": {"document_id": sorted(excluded)}}]}}
            async with httpx.AsyncClient(auth=auth, timeout=120) as client:
                base = f"{cfg.elasticsearch_endpoint}/{cfg.elasticsearch_index}"
                count_response = await client.post(f"{base}/_count", json={"query": filters})
                count_response.raise_for_status()
                assert count_response.json()["count"] == len(remaining)
                remaining_ordered = sorted(remaining)
                batches = [remaining_ordered[start:start+1000] for start in range(0, len(remaining), 1000)]
                for query, vector in zip(queries, vectors, strict=True):
                    seen = set()
                    scored = []
                    for batch in batches:
                        batch_filter = {"bool": {"filter": [filters, {"terms": {"document_id": batch}}]}}
                        response = await client.post(f"{base}/_search", json={
                            "size": len(batch), "_source": ["document_id", "chunk_id"],
                            "knn": {"field": "embedding", "query_vector": vector, "k": len(batch),
                                    "num_candidates": 2000, "filter": batch_filter},
                        })
                        if not response.is_success:
                            print(json.dumps({"search_error": response.json().get("error")}), file=sys.stderr)
                        response.raise_for_status()
                        page = response.json()
                        assert not page.get("timed_out") and page["_shards"]["failed"] == 0
                        hits = page["hits"]["hits"]
                        assert {hit["_source"]["document_id"] for hit in hits} == set(batch), "批次覆盖不完整"
                        for hit in hits:
                            source = hit["_source"]
                            key = source["document_id"]
                            assert key not in seen
                            assert source["chunk_id"] == records[key]["summary_chunk_id"]
                            seen.add(key)
                            scored.append((key, hit["_score"]))
                    assert seen == remaining, "向量评分覆盖不完整"
                    for rank, (key, score) in enumerate(sorted(scored, key=lambda item: (-item[1], item[0])), 1):
                        records[key]["matches"].append({"query": query["name"], "rank": rank, "score": score})
                    print(f"全量向量评分完成: {query['name']}，{len(seen)} 条", file=sys.stderr, flush=True)
            candidate_ids = [key for key in remaining if records[key]["signals"]]
            bodies = (await db.execute(text("""
                SELECT knowledge_id, string_agg(content, E'\n\n' ORDER BY chunk_index) AS body
                FROM chunks WHERE knowledge_id = ANY(CAST(:ids AS uuid[]))
                  AND deleted_at IS NULL AND is_enabled = true
                  AND chunk_type IN ('text','image_ocr','image_caption')
                GROUP BY knowledge_id
            """), {"ids": candidate_ids})).mappings().all()
            for row in bodies:
                records[str(row["knowledge_id"])]["body"] = row["body"]
            ordered = sorted(records.values(), key=lambda row: (
                row["known_issue"], not bool(row["signals"]),
                min((hit["rank"] for hit in row["matches"]), default=100000), row["id"]))
            print(json.dumps({"observed_at": datetime.now(timezone.utc).isoformat(),
                "knowledge_base_id": KB, "total_summary_documents": len(records),
                "excluded_ids": sorted(excluded), "remaining_documents": len(remaining),
                "english_nonempty": sum(bool(x["original"]) for x in records.values()),
                "chinese_nonempty": sum(bool(x["chinese"]) for x in records.values()),
                "embedding_model": model["name"], "queries": queries,
                "query_characters": sum(len(x["query"]) for x in queries),
                "vector_scoring": "ID batches of at most 1000; k equals batch size; every ID verified returned",
                "new_signal_candidates": len(candidate_ids),
                "rule_document_counts": dict(Counter(name for key in candidate_ids
                    for name in {x["rule"] for x in records[key]["signals"]})),
                "known_detected_by_rules": sum(bool(records[key]["signals"]) for key in excluded),
                "records": ordered}, ensure_ascii=False, default=str), flush=True)
    finally:
        await engine.dispose()


def local_main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--prior-audit", required=True)
    parser.add_argument("--confirmed", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--host", default="fayu-dev-tsk")
    parser.add_argument("--backend", default="/home/tsk/projects/darpa_fullstack/darpa_backend")
    args = parser.parse_args()
    prior = json.loads(Path(args.prior_audit).read_text())
    confirmed = json.loads(Path(args.confirmed).read_text())
    excluded = set(prior["excluded_ids"]) | {row["document_id"] for row in confirmed["records"]}
    payload = {"excluded_ids": sorted(excluded), "queries": [
        {"name": query["name"], "query": query["query"]} for query in prior["queries"]]}
    command = f"cd {shlex.quote(args.backend)} && .venv/bin/python - --remote {shlex.quote(json.dumps(payload))}"
    with Path(args.output).open("x") as output:
        result = subprocess.run(["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=10", args.host, command],
                                input=Path(__file__).read_text(), text=True, stdout=output)
        if result.returncode:
            raise SystemExit(f"远程审计失败，退出码 {result.returncode}")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--remote":
        asyncio.run(remote_main(json.loads(sys.argv[2])))
    else:
        local_main()
