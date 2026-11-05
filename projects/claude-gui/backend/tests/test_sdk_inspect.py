import claude_agent_sdk as s

def test_inspect_sdk(capsys):
    print("FILE:", s.__file__)
    print("PUBLIC:", [n for n in dir(s) if not n.startswith("_")])
    for name in ["ClaudeSDKClient", "ClaudeAgentOptions", "PermissionResultAllow", "PermissionResultDeny", "query", "ResultMessage"]:
        print("HAS", name, hasattr(s, name))