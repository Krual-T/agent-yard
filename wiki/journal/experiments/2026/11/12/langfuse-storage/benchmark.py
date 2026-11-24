"""Paired Langfuse payload measurement; synthetic data, no network exports.

Usage: uv run --no-project --python FIXED_ENV/bin/python this.py REPO develop|nanwang short|long RESULT.json
Run against a detached original checkout and the PR checkout using the same dependency environment.
"""
from __future__ import annotations

import asyncio
from collections import Counter
import gzip
import importlib
from importlib.metadata import version
import json
from pathlib import Path
import random
import subprocess
import sys
import tempfile
from uuid import uuid4

repo, branch, scenario, destination = sys.argv[1:]
sys.path.insert(0, repo)

from google.protobuf.json_format import MessageToDict
from langchain.agents import create_agent
from langchain_core.language_models.fake_chat_models import FakeMessagesListChatModel
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from langchain_core.tools import tool
from langfuse import Langfuse
from langfuse.langchain import CallbackHandler
from langgraph.types import Overwrite
from opentelemetry.exporter.otlp.proto.common.trace_encoder import encode_spans
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

prefix = 'app.modules.agent.harness.middleware' if branch == 'develop' else 'server.agent_runtime.middleware'

def middleware(module, name, **kwargs):
    return getattr(importlib.import_module(f'{prefix}.{module}'), name)(**kwargs)

class MeasurementModel(FakeMessagesListChatModel):
    model_name: str = 'synthetic-storage-benchmark'

    def bind_tools(self, tools, *, tool_choice=None, **kwargs):
        return self

    @property
    def _identifying_params(self):
        return {'model_name': self.model_name}

@tool
def synthetic_tool(value: int) -> dict:
    """Return a deterministic, synthetic tool result."""
    return {'success': True, 'value': value}

vocabulary = ('policy planning meeting report resource service training power network equipment station energy demand supply market province county manager department regulation requirement process approval budget project analysis result source record document workflow quality review measure research reference schedule implementation operation decision system platform development protection capacity performance cost evaluation support model task').split()
rng = random.Random(20261112)

def text_payload(length):
    words = rng.choices(vocabulary, k=length // 3 + 1)
    return ' '.join(words)[:length]

def history_payload():
    count = 225 if scenario == 'long' else 20
    body_size = 14000 if scenario == 'long' else 128
    messages = []
    while len(messages) + 3 <= count:
        index = len(messages) // 3
        messages.extend([
            HumanMessage(content=text_payload(body_size), id=f'history-human-{index}'),
            AIMessage(content=text_payload(2000 if scenario == 'long' else 32), id=f'history-ai-{index}',
                      tool_calls=[{'name':'synthetic_tool','args':{'value':index},'id':f'history-call-{index}','type':'tool_call'}]),
            ToolMessage(content=text_payload(body_size), id=f'history-tool-{index}', name='synthetic_tool', tool_call_id=f'history-call-{index}',
                        additional_kwargs={'subtask_execution_summary':text_payload(177417)} if scenario == 'long' and index < 21 else {}),
        ])
    while len(messages) < count:
        index = len(messages)
        messages.append(HumanMessage(content=text_payload(body_size), id=f'history-tail-{index}'))
    for message in messages:
        message.additional_kwargs['created_at'] = '2026-11-12T00:00:00+00:00'
    return messages

async def measure():
    temporary = tempfile.TemporaryDirectory(prefix='langfuse-storage-runtime-')
    runtime_root = Path(temporary.name)
    application = 'app.core' if branch == 'develop' else 'server.application'
    runtime_prefix = 'app.modules.agent.harness' if branch == 'develop' else 'server.agent_runtime'
    sandbox_prefix = 'app.modules.agent.sandbox' if branch == 'develop' else 'server.sandbox'
    settings = importlib.import_module(f'{application}.settings')
    RuntimePaths = importlib.import_module(f'{application}.paths').RuntimePaths
    runtime_settings = importlib.import_module(f'{runtime_prefix}.runtime_settings')
    SandboxPaths = importlib.import_module(f'{sandbox_prefix}.sandbox_paths').SandboxPaths
    runtime_settings.configure_agent_runtime_settings(
        environment='test', agent_runtime=settings.AgentRuntimeSettings(),
        observability=settings.ObservabilitySettings(), web_search=settings.WebSearchSettings(),
        academic_sources=settings.AcademicSourceSettings(),
        runtime_paths=RuntimePaths(**{name: runtime_root / name for name in
            ('temp', 'downloads', 'data', 'sandboxes', 'skills_runtime', 'logs')}),
    )
    sandbox_id = 'synthetic-storage-benchmark'
    sandbox_paths = SandboxPaths(runtime_root / 'sandboxes', sandbox_id)
    exporter = InMemorySpanExporter()
    provider = TracerProvider()
    public_key = f'pk-lf-storage-benchmark-{uuid4()}'
    if branch == 'develop':
        handler_module = importlib.import_module('app.core.langfuse_callbacks')
        Handler = handler_module.ToolOutcomeLangfuseHandler
    else:
        module_path = Path(repo) / 'server/agent_runtime/langfuse_callbacks.py'
        handler_module = (importlib.import_module('server.agent_runtime.langfuse_callbacks')
                          if module_path.exists() else None)
        Handler = handler_module.TracePolicyLangfuseHandler if handler_module else CallbackHandler
    mask = getattr(handler_module, 'mask_agent_trace_payloads', None)
    client = Langfuse(public_key=public_key, secret_key='synthetic-local-test-secret',
                      tracer_provider=provider, span_exporter=exporter, sample_rate=1.0,
                      **({'mask_otel_spans': mask} if mask else {}))
    handler = Handler(public_key=public_key)
    handler.raise_error = True
    history = history_payload()
    expected = {message.id: message.content for message in history}
    expected_summaries = {message.id: message.additional_kwargs['subtask_execution_summary']
                          for message in history if 'subtask_execution_summary' in message.additional_kwargs}
    responses = [
        AIMessage(content='', id='benchmark-tool-request',
                  tool_calls=[{'name':'synthetic_tool','args':{'value':42},'id':'benchmark-call','type':'tool_call'}],
                  usage_metadata={'input_tokens':100000,'output_tokens':12,'total_tokens':100012}),
        AIMessage(content='synthetic-benchmark-answer', id='benchmark-final',
                  usage_metadata={'input_tokens':100020,'output_tokens':8,'total_tokens':100028}),
    ]
    model = MeasurementModel(responses=responses, profile={'max_input_tokens':10000000})
    hooks = [
        middleware('dangling_tool_call','DanglingToolCallMiddleware'),
        middleware('context_compact','ContextCompactMiddleware', model=model,
                   trigger_tokens=10000000, context_budget_tokens=10000000, user_message_tokens=5000000),
        middleware('model_runtime_context','ModelRuntimeContextMiddleware'),
        middleware('step_budget','StepBudgetMiddleware',recursion_limit=10000),
        middleware('invalid_tool_call_retry','InvalidToolCallRetryMiddleware'),
        middleware('exclusive_tool_call_retry','ExclusiveToolCallRetryMiddleware',
                   **({'tool_entries':{}} if branch == 'develop' else {})),
        middleware('message_timestamp','MessageTimestampMiddleware'),
    ]
    agent = create_agent(model=model, tools=[synthetic_tool], middleware=hooks)
    hook_event_count = 0
    original_stream_messages = False
    archive_update_event_preserved = False
    result = None
    try:
        async for event in agent.astream_events({'messages':history}, config={
                'callbacks':[handler], 'recursion_limit':10000,
                'configurable':{'sandbox_id':sandbox_id, 'assistant_id':'synthetic-storage-benchmark'},
        }, version='v2'):
            if event['event'] == 'on_chain_start' and 'Middleware.' in event['name']:
                hook_event_count += 1
                incoming = event['data'].get('input',{}).get('messages',[])
                if incoming:
                    original_stream_messages = original_stream_messages or incoming[0].content == history[0].content
            if event['event'] == 'on_chain_end' and event['name'] == 'LangGraph':
                result = event['data']['output']
            if event['event'] == 'on_chain_end' and event['name'] == 'ContextCompactMiddleware.before_model':
                update = event['data'].get('output')
                if isinstance(update, dict) and isinstance(update.get('messages'), Overwrite):
                    archive_update_event_preserved = update['messages'].value[0].content == history[0].content
        client.flush()
        assert result is not None
        result_messages = {message.id:message for message in result['messages']}
        assert all(result_messages[key].content == content for key,content in expected.items())
        def restored_summary(message):
            metadata = message.additional_kwargs
            if 'subtask_execution_summary' in metadata:
                return metadata['subtask_execution_summary']
            reference = metadata['subtask_execution_summary_archive']
            path = sandbox_paths.to_host_path(reference['archive_path'])
            payload = json.loads(''.join(json.loads(line) for line in path.read_text().splitlines()))
            return payload['additional_kwargs']['subtask_execution_summary']
        assert all(restored_summary(result_messages[key]) == content for key,content in expected_summaries.items())
        assert result_messages['benchmark-final'].content == responses[-1].content
        tool_result = next(message for message in result['messages'] if isinstance(message,ToolMessage) and message.tool_call_id == 'benchmark-call')
        assert json.loads(tool_result.content) == {'success':True,'value':42}
        spans = exporter.get_finished_spans()
        hooks_exported = [span for span in spans if 'Middleware.' in span.name]
        generations = [span for span in spans if span.attributes.get('langfuse.observation.type') == 'generation']
        roots = [span for span in spans if span.parent is None]
        tools = [span for span in spans if span.name == 'synthetic_tool']
        archived_count = sum('subtask_execution_summary_archive' in message.additional_kwargs
                             for message in result_messages.values())
        if mask:
            assert all(json.loads(span.attributes['langfuse.observation.output']) == {}
                       for span in spans if span.name == 'ContextCompactMiddleware.before_model')
        if archived_count:
            assert archive_update_event_preserved
        assert len(generations) == 2 and len(tools) == 1 and len(roots) == 1
        assert json.loads(tools[0].attributes['langfuse.observation.input']) == {'value':42}
        assert sum(json.loads(span.attributes['langfuse.observation.usage_details'])['total'] for span in generations) == 200040
        assert all(history[0].content in span.attributes['langfuse.observation.input'] for span in generations)
        assert original_stream_messages and hook_event_count == len(hooks_exported)
        request = encode_spans(spans)
        wire = request.SerializeToString()
        resource_spans = MessageToDict(request)['resourceSpans']
        raw_json = json.dumps(resource_spans,ensure_ascii=False,separators=(',',':')).encode('utf-8')
        def attr_size(span,key):
            return len(str(span.attributes.get(key,'')).encode('utf-8'))
        rows = [dict(name=span.name, input_bytes=attr_size(span,'langfuse.observation.input'),
                     output_bytes=attr_size(span,'langfuse.observation.output')) for span in spans]
        result_data = {
            'branch':branch,'scenario':scenario,
            'source_commit':subprocess.check_output(['git','-C',repo,'rev-parse','HEAD'],text=True).strip(),
            'export_mask_enabled': mask is not None,
            'archived_summary_count':archived_count,
            'versions':{package:version(package) for package in ['langchain','langchain-core','langgraph','langfuse']},
            'history_messages':len(history),
            'history_state_json_bytes':len(json.dumps({'messages':[message.model_dump(mode='json') for message in history]},ensure_ascii=False).encode('utf-8')),
            'span_count':len(spans),'hook_span_count':len(hooks_exported),'generation_count':len(generations),'tool_count':len(tools),
            'span_names':dict(Counter(span.name for span in spans)),
            'input_output_bytes':sum(row['input_bytes']+row['output_bytes'] for row in rows),
            'middleware_input_bytes':sum(attr_size(span,'langfuse.observation.input') for span in hooks_exported),
            'middleware_inputs_empty':all(json.loads(span.attributes['langfuse.observation.input']) == {} for span in hooks_exported),
            'otlp_protobuf_bytes':len(wire),'otlp_gzip_bytes':len(gzip.compress(wire,mtime=0)),
            'resource_spans_json_bytes':len(raw_json),
            'checks':{'business_history_preserved':True,'summary_metadata_preserved':True,'model_input_preserved':True,
                      'model_usage_preserved':True,'tool_input_result_preserved':True,'original_event_stream_preserved':True},
            'archive_update_event_preserved':archive_update_event_preserved if archived_count else None,
            'spans':rows,
        }
        Path(destination).write_text(json.dumps(result_data,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps({key:value for key,value in result_data.items() if key not in ('spans','span_names')},ensure_ascii=False))
    finally:
        client.shutdown()
        provider.shutdown()
        runtime_settings.clear_agent_runtime_settings()
        temporary.cleanup()

asyncio.run(measure())
