import java.util.*;

// Tries: a tree keyed by characters, one edge per letter, with an end-of-word flag. insert and prefix lookup cost
// O(L) for a word of length L, independent of how many words are stored. Children as int-indexed arrays (26 for
// lowercase letters) are fast; a HashMap per node saves memory for large alphabets. Bitwise tries store numbers
// bit by bit for XOR problems.
public class DsaTrie {
    static final class Node {
        final Node[] next = new Node[26];
        boolean end;
        List<String> top = new ArrayList<>();   // used only by suggestions: up to 3 smallest words through this node
    }

    // LeetCode 211 Design Add and Search Words: '.' matches any letter, so search branches into all children.
    static final class WordDictionary {
        private final Node root = new Node();
        void addWord(String w) {
            Node n = root;
            for (char c : w.toCharArray()) n = n.next[c - 'a'] == null ? (n.next[c - 'a'] = new Node()) : n.next[c - 'a'];
            n.end = true;
        }
        boolean search(String w) { return search(root, w, 0); }
        private boolean search(Node n, String w, int i) {
            if (n == null) return false;
            if (i == w.length()) return n.end;
            char c = w.charAt(i);
            if (c != '.') return search(n.next[c - 'a'], w, i + 1);
            for (Node child : n.next) if (search(child, w, i + 1)) return true;
            return false;
        }
    }

    // LeetCode 648 Replace Words: walk each word down the trie of roots and stop at the first end-of-word.
    static String replaceWords(List<String> dictionary, String sentence) {
        Node root = new Node();
        for (String r : dictionary) {
            Node n = root;
            for (char c : r.toCharArray()) n = n.next[c - 'a'] == null ? (n.next[c - 'a'] = new Node()) : n.next[c - 'a'];
            n.end = true;
        }
        StringJoiner out = new StringJoiner(" ");
        for (String w : sentence.split(" ")) {
            Node n = root;
            String replaced = w;
            for (int i = 0; i < w.length() && n != null; i++) {
                n = n.next[w.charAt(i) - 'a'];
                if (n != null && n.end) { replaced = w.substring(0, i + 1); break; }
            }
            out.add(replaced);
        }
        return out.toString();
    }

    // LeetCode 1268 Search Suggestions System: insert sorted products; each node keeps the first three words through it.
    static List<List<String>> suggestedProducts(String[] products, String searchWord) {
        String[] sorted = products.clone();
        Arrays.sort(sorted);
        Node root = new Node();
        for (String p : sorted) {
            Node n = root;
            for (char c : p.toCharArray()) {
                if (n.next[c - 'a'] == null) n.next[c - 'a'] = new Node();
                n = n.next[c - 'a'];
                if (n.top.size() < 3) n.top.add(p);
            }
        }
        List<List<String>> out = new ArrayList<>();
        Node n = root;
        for (char c : searchWord.toCharArray()) {
            n = n == null ? null : n.next[c - 'a'];
            out.add(n == null ? List.of() : n.top);
        }
        return out;
    }

    // LeetCode 421 Maximum XOR of Two Numbers: a binary trie over 31 bits; greedily take the opposite bit when it exists.
    static int findMaximumXOR(int[] nums) {
        int[][] child = new int[nums.length * 31 + 1][2];
        int size = 1, best = 0;
        for (int x : nums) {
            int node = 0, alt = 0, gain = 0;
            for (int b = 30; b >= 0; b--) {
                int bit = (x >>> b) & 1;
                if (child[node][bit] == 0) child[node][bit] = size++;
                node = child[node][bit];
            }
            for (int b = 30; b >= 0; b--) {
                int bit = (x >>> b) & 1;
                if (child[alt][bit ^ 1] != 0) { gain |= 1 << b; alt = child[alt][bit ^ 1]; }
                else alt = child[alt][bit];
            }
            best = Math.max(best, gain);
        }
        return best;
    }

    public static void main(String[] args) {
        WordDictionary d = new WordDictionary();
        for (String w : List.of("bad", "dad", "mad")) d.addWord(w);
        System.out.println("211 search pad, bad, .ad, b.. = " + List.of(d.search("pad"), d.search("bad"), d.search(".ad"), d.search("b..")));
        System.out.println("648 replaceWords = " + replaceWords(List.of("cat", "bat", "rat"), "the cattle was rattled by the battery"));
        System.out.println("1268 suggestedProducts(mouse) = " + suggestedProducts(new String[] {"mobile", "mouse", "moneypot", "monitor", "mousepad"}, "mouse"));
        System.out.println("421 findMaximumXOR([3,10,5,25,2,8]) = " + findMaximumXOR(new int[] {3, 10, 5, 25, 2, 8}));
    }
}
