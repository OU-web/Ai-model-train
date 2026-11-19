"""Checks that the installed claude_agent_sdk still matches what runner.py relies on."""
import dataclasses
import inspect

import claude_agent_sdk as sdk

RUNNER_OPTIONS = {"cwd", "setting_sources", "allowed_tools", "permission_mode",
                  "max_turns", "can_use_tool", "env"}


def test_options_accept_every_field_the_runner_passes():
    names = {f.name for f in dataclasses.fields(sdk.ClaudeAgentOptions)}
    assert RUNNER_OPTIONS <= names
    assert {"model"} <= names  # runner adds model only when the setting is not "auto"


def test_client_is_an_async_context_manager_with_query_and_receive():
    assert inspect.isclass(sdk.ClaudeSDKClient)
    for method in ("__aenter__", "__aexit__", "query", "receive_response"):
        assert hasattr(sdk.ClaudeSDKClient, method), method


def test_permission_results_exist_for_can_use_tool():
    assert sdk.PermissionResultAllow and sdk.PermissionResultDeny


def test_result_message_carries_the_fields_the_runner_reads():
    msg = sdk.ResultMessage(
        subtype="success", duration_ms=1, duration_api_ms=1, is_error=False,
        num_turns=2, session_id="s1", result="done",
        usage={"input_tokens": 3}, model_usage={}, permission_denials=[],
    )
    for field in ("subtype", "num_turns", "usage", "model_usage",
                  "permission_denials", "session_id", "result", "is_error"):
        assert hasattr(msg, field), field
