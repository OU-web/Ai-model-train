import claude_agent_sdk as s
print("FILE:", s.__file__)
print("PUBLIC:", [n for n in dir(s) if not n.startswith("_")])