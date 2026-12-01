import java.util.*;

// Trees: decide what each recursive call returns (height, validity, a found node) and what it needs from its parent
// (bounds, depth). BFS with a queue gives level order. Recursion depth is the tree height, O(n) time overall.
public class DsaTrees {
    record Node(int val, Node left, Node right) {}
    static Node leaf(int v) { return new Node(v, null, null); }

    // LeetCode 102 Binary Tree Level Order Traversal: BFS, process one level (queue size) at a time.
    static List<List<Integer>> levelOrder(Node root) {
        List<List<Integer>> out = new ArrayList<>();
        Deque<Node> q = new ArrayDeque<>();
        if (root != null) q.add(root);
        while (!q.isEmpty()) {
            List<Integer> level = new ArrayList<>();
            for (int size = q.size(); size > 0; size--) {
                Node n = q.poll();
                level.add(n.val());
                if (n.left() != null) q.add(n.left());
                if (n.right() != null) q.add(n.right());
            }
            out.add(level);
        }
        return out;
    }

    // LeetCode 98 Validate Binary Search Tree: pass (low, high) bounds down; long avoids Integer.MIN/MAX edge cases.
    static boolean isValidBST(Node n, long low, long high) {
        if (n == null) return true;
        if (n.val() <= low || n.val() >= high) return false;
        return isValidBST(n.left(), low, n.val()) && isValidBST(n.right(), n.val(), high);
    }

    // LeetCode 236 Lowest Common Ancestor: return the node if found; the first node with hits on both sides is the LCA.
    static Node lca(Node n, int p, int q) {
        if (n == null || n.val() == p || n.val() == q) return n;
        Node l = lca(n.left(), p, q), r = lca(n.right(), p, q);
        return l != null && r != null ? n : (l != null ? l : r);
    }

    // LeetCode 1448 Count Good Nodes: carry the max seen on the path from the root.
    static int goodNodes(Node n, int maxSoFar) {
        if (n == null) return 0;
        int good = n.val() >= maxSoFar ? 1 : 0;
        int m = Math.max(maxSoFar, n.val());
        return good + goodNodes(n.left(), m) + goodNodes(n.right(), m);
    }

    public static void main(String[] args) {
        Node tree = new Node(3, new Node(5, new Node(6, null, null), new Node(2, leaf(7), leaf(4))), new Node(1, leaf(0), leaf(8)));
        System.out.println("102 levelOrder = " + levelOrder(tree));
        Node bst = new Node(5, new Node(3, leaf(2), leaf(4)), new Node(8, leaf(7), leaf(9)));
        Node bad = new Node(5, leaf(1), new Node(4, leaf(3), leaf(6)));
        System.out.println("98 isValidBST(bst) = " + isValidBST(bst, Long.MIN_VALUE, Long.MAX_VALUE) + ", isValidBST(bad) = " + isValidBST(bad, Long.MIN_VALUE, Long.MAX_VALUE));
        System.out.println("236 lca(5, 4) = " + lca(tree, 5, 4).val() + ", lca(5, 1) = " + lca(tree, 5, 1).val());
        Node g = new Node(3, new Node(1, leaf(3), null), new Node(4, leaf(1), leaf(5)));
        System.out.println("1448 goodNodes([3,1,4,3,null,1,5]) = " + goodNodes(g, Integer.MIN_VALUE));
    }
}
