"""Synthetic local-only Langfuse generation vs. ChatOpenAI HTTP payload evidence.

Run from the task checkout with:
    uv run --no-sync python /path/to/generation_http_comparison.py

The model uses httpx.MockTransport and Langfuse uses InMemorySpanExporter.
No real model or Langfuse endpoint is contacted; no credentials are loaded.
"""
from importlib.metadata import version
from pathlib import Path
from uuid import uuid4
import json
import os
import tempfile

os.environ['LANGSMITH_TRACING'] = 'false'
os.environ['LANGSMITH_TRACING_V2'] = 'false'

import httpx
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage
from langfuse import Langfuse
from langfuse.types import MaskOtelSpansResult, OtelSpanPatch
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from app.core.langfuse_callbacks import ToolOutcomeLangfuseHandler

ARTIFACTS = Path(tempfile.mkdtemp(prefix="langfuse-generation-payload-"))
SUMMARY_FIELD = 'subtask_execution_summary'
HTTP_REQUESTS = []


def mock_model_http(request):
    assert request.url.host == 'synthetic.invalid'
    assert request.url.path == '/v1/chat/completions'
    HTTP_REQUESTS.append(request.content)
    return httpx.Response(200, json={
        'id': 'chatcmpl-synthetic', 'object': 'chat.completion',
        'created': 1, 'model': 'synthetic-model',
        'choices': [{'index': 0,
                     'message': {'role': 'assistant', 'content': 'synthetic-answer'},
                     'finish_reason': 'stop'}],
        'usage': {'prompt_tokens': 12, 'completion_tokens': 3, 'total_tokens': 15},
    })


def prune_summary(data):
    if isinstance(data, list):
        return [prune_summary(value) for value in data]
    if isinstance(data, dict):
        result = {}
        for key, value in data.items():
            if key == 'additional_kwargs' and isinstance(value, dict):
                result[key] = {child_key: prune_summary(child_value)
                               for child_key, child_value in value.items()
                               if child_key != SUMMARY_FIELD}
            else:
                result[key] = prune_summary(value)
        return result
    return data


def sdk_mask(*, data, **kwargs):
    return prune_summary(data)


def export_mask(*, params):
    patches = {}
    for identifier, span in params.spans.items():
        replacements = {}
        for key in ('langfuse.observation.input', 'langfuse.observation.output'):
            raw = span.attributes.get(key)
            if not isinstance(raw, str) or SUMMARY_FIELD not in raw:
                continue
            value = json.loads(raw)
            trimmed = prune_summary(value)
            if trimmed != value:
                replacements[key] = json.dumps(trimmed, ensure_ascii=False,
                                               separators=(',', ':'))
        if replacements:
            patches[identifier] = OtelSpanPatch(set_attributes=replacements)
    return MaskOtelSpansResult(span_patches=patches)


def compact_bytes(value):
    return len(json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode())


summary = [{'role': 'ai', 'tool_calls': [{
    'name': 'write_file',
    'args_preview': str({'path': 'report.txt', 'content': 'x' * 1048576}),
}]}]
extra = {
    SUMMARY_FIELD: summary,
    'subtask_result_archive': {'path': 'subtask.txt', 'success': True},
    'subtask_thread_id': 'synthetic-subtask',
    'subagent_type': 'synthetic-agent',
}
clean_messages = [
    HumanMessage(content='synthetic-user'),
    AIMessage(content='', tool_calls=[{
        'name': 'spawn_agent', 'args': {'task': 'synthetic-task'},
        'id': 'subtask-call', 'type': 'tool_call',
    }]),
    ToolMessage(content='synthetic-subtask-result', tool_call_id='subtask-call'),
]
enriched_messages = clean_messages[:-1] + [
    clean_messages[-1].model_copy(update={'additional_kwargs': extra})
]
original_extra = json.dumps(enriched_messages[-1].additional_kwargs, sort_keys=True)


def run_case(label, messages, client_options=None):
    exporter = InMemorySpanExporter()
    provider = TracerProvider()
    public_key = 'pk-lf-synthetic-' + str(uuid4())
    client = Langfuse(
        public_key=public_key, secret_key='synthetic-secret',
        base_url='http://127.0.0.1:1', tracer_provider=provider,
        span_exporter=exporter, **(client_options or {}),
    )
    handler = ToolOutcomeLangfuseHandler(public_key=public_key)
    try:
        with httpx.Client(transport=httpx.MockTransport(mock_model_http)) as http:
            model = ChatOpenAI(
                model='synthetic-model', api_key='synthetic-key',
                base_url='https://synthetic.invalid/v1', http_client=http,
                use_responses_api=False, max_retries=0,
            )
            response = model.invoke(messages, config={'callbacks': [handler]})
        client.flush()
        (span,) = exporter.get_finished_spans()
        trace_raw = span.attributes['langfuse.observation.input']
        trace_data = json.loads(trace_raw)
        http_raw = HTTP_REQUESTS[-1]
        http_data = json.loads(http_raw)
        http_path = ARTIFACTS / f'{label}.http-body.json'
        trace_path = ARTIFACTS / f'{label}.generation-input.json'
        http_path.write_bytes(http_raw)
        trace_path.write_text(trace_raw)
        trace_additional = trace_data[-1].get('additional_kwargs', {})
        traced_summary = trace_additional.get(SUMMARY_FIELD)
        return {
            'case': label,
            'http_body_utf8_bytes': len(http_raw),
            'http_messages_compact_json_utf8_bytes': compact_bytes(http_data['messages']),
            'generation_input_utf8_bytes': len(trace_raw.encode()),
            'generation_input_compact_json_utf8_bytes': compact_bytes(trace_data),
            'trace_summary_compact_json_utf8_bytes': compact_bytes(traced_summary)
                if traced_summary is not None else 0,
            'http_tool_message': http_data['messages'][-1],
            'trace_tool_message_keys': list(trace_data[-1]),
            'trace_tool_additional_kwargs_keys': list(trace_additional),
            'summary_path': '$[-1].additional_kwargs.subtask_execution_summary',
            'model_response': response.content,
            'model_usage': dict(response.usage_metadata),
            'http_payload_path': str(http_path),
            'generation_input_path': str(trace_path),
        }
    finally:
        client.shutdown()
        provider.shutdown()


cases = [
    run_case('clean', clean_messages),
    run_case('enriched', enriched_messages),
    run_case('sdk-masked', enriched_messages, {'mask': sdk_mask}),
    run_case('export-masked', enriched_messages, {'mask_otel_spans': export_mask}),
]
results = {
    'versions': {name: version(name) for name in (
        'langfuse', 'langchain', 'langchain-core', 'langgraph',
        'langchain-openai', 'openai', 'httpx',
    )},
    'boundary': 'ChatOpenAI.invoke, httpx.MockTransport, real Langfuse SDK, InMemorySpanExporter',
    'synthetic_summary_content_bytes': 1048576,
    'summary_is_in_message_additional_kwargs': True,
    'http_bodies_identical': all(raw == HTTP_REQUESTS[0] for raw in HTTP_REQUESTS),
    'original_message_additional_kwargs_unchanged':
        json.dumps(enriched_messages[-1].additional_kwargs, sort_keys=True) == original_extra,
    'cases': cases,
}
assert results['http_bodies_identical']
assert results['original_message_additional_kwargs_unchanged']
assert SUMMARY_FIELD in cases[1]['trace_tool_additional_kwargs_keys']
assert all(SUMMARY_FIELD not in case['trace_tool_additional_kwargs_keys']
           for case in (cases[0], cases[2], cases[3]))
assert all(case['model_usage']['total_tokens'] == 15 for case in cases)
result_path = ARTIFACTS / 'comparison-results.json'
result_path.write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'result_path': str(result_path),
                  'versions': results['versions'],
                  'cases': [{key: case[key] for key in (
                      'case', 'http_body_utf8_bytes', 'generation_input_utf8_bytes',
                      'trace_tool_additional_kwargs_keys',
                  )} for case in cases],
                  'http_bodies_identical': results['http_bodies_identical'],
                  'original_message_additional_kwargs_unchanged':
                      results['original_message_additional_kwargs_unchanged']},
                 ensure_ascii=False))
