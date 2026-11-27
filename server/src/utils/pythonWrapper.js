export function buildPythonHarness({ userCode, functionName, inputData }) {
  const argsBase64 = Buffer.from(JSON.stringify(inputData.args || [])).toString('base64');

  return `
import sys
import json
import base64

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def _build_tree(nodes):
    if not nodes:
        return None
    root = TreeNode(nodes[0])
    queue = [root]
    i = 1
    while queue and i < len(nodes):
        curr = queue.pop(0)
        if i < len(nodes) and nodes[i] is not None:
            curr.left = TreeNode(nodes[i])
            queue.append(curr.left)
        i += 1
        if i < len(nodes) and nodes[i] is not None:
            curr.right = TreeNode(nodes[i])
            queue.append(curr.right)
        i += 1
    return root

def _tree_to_list(root):
    if not root:
        return []
    res = []
    queue = [root]
    while queue:
        curr = queue.pop(0)
        if curr:
            res.append(curr.val)
            queue.append(curr.left)
            queue.append(curr.right)
        else:
            res.append(None)
    while res and res[-1] is None:
        res.pop()
    return res

${userCode}

def _run():
    raw_args_json = base64.b64decode("${argsBase64}").decode('utf-8')
    args = json.loads(raw_args_json)
    
    if "${functionName}" == "invertTree" and len(args) == 1 and isinstance(args[0], list):
        args[0] = _build_tree(args[0])

    sol = Solution()
    fn = getattr(sol, "${functionName}")
    res = fn(*args)

    if isinstance(res, TreeNode):
        res = _tree_to_list(res)

    print("__RESULT_START__")
    print(json.dumps({"success": True, "result": res}))
    print("__RESULT_END__")

try:
    _run()
except Exception as e:
    print("__RESULT_START__")
    print(json.dumps({"success": False, "error": str(e), "error_type": type(e).__name__}))
    print("__RESULT_END__")
`;
}
