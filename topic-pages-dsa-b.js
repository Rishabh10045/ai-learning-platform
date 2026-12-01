// DSA pages added in Dec 2026 (gaps audit): tries and union-find. Same contract as topic-pages-dsa.js; practice lists
// were verified on LeetCode's public GraphQL endpoint (Medium, not paid-only) and saved in checks/dsa-leetcode.json.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { dsaCode } from './topic-pages-dsa-code.js';
import { dsaProblems, leetcodeUrl } from './topic-dsa-problems.js';

const lc = (id, title, slug) => source('LeetCode ' + id + ' · ' + title, leetcodeUrl(slug));
const problems = id => dsaProblems[id].map(p => ({ id: p.id, title: p.title, url: leetcodeUrl(p.slug) }));

export const dsaPagesB = {
  'dsa-trie': makePage('dsa-trie', {
    title: 'Tries',
    why: 'A trie answers prefix questions in time proportional to the length of the query, not the number of stored words. Interviewers use it for autocomplete, word dictionaries with wildcards, replacing words by roots and, in a bitwise form, maximum XOR problems. Knowing when a HashSet is enough and when a trie wins is part of the answer.',
    visual: 'A tree whose root has up to 26 edges labelled a to z. Following m, o, u, s, e spells mouse; a small flag on the last node marks a complete word, and the nodes along the way are shared by every word starting with the same letters.',
    sections: [
      section('dsa-trie-idea', 'The idea: share prefixes in a tree',
        'Each node represents a prefix. A child edge adds one character, so the path from the root to a node spells that prefix, and a boolean end flag marks prefixes that are whole words. Inserting or looking up a word of length L takes O(L) steps, no matter how many words are stored. Words that share a beginning share nodes, which is what makes prefix queries cheap.',
        'The usual node holds an array of 26 child references for lowercase English letters. Array indexing by c - \'a\' is fast and simple. For larger alphabets, such as Unicode text or URL paths, a HashMap<Character, Node> per node saves memory because most nodes have only a few children.',
        'Compared with a HashSet<String>, a trie answers "does any word start with this prefix?" and "list words with this prefix" directly, while a set needs a scan. A set is simpler and often faster for exact lookups only, so mention it as the baseline before choosing the trie.'),
      section('dsa-trie-patterns', 'Four problem shapes in the template',
        'Wildcard search (LeetCode 211) treats \'.\' as any letter: at a dot, the search branches into every non-null child, which is a depth-first search limited by the word length. Replace Words (LeetCode 648) builds a trie of roots and walks each sentence word down it, stopping at the first node whose end flag is set, which yields the shortest root.',
        'Search Suggestions (LeetCode 1268) sorts the products first and stores, at each node, the first three words that pass through it. Typing each letter then moves one node down and returns that list, so each keystroke costs O(1) after the build. Maximum XOR (LeetCode 421) inserts numbers bit by bit from the highest bit into a binary trie and, for each number, greedily follows the opposite bit when that child exists, building the largest XOR one bit at a time.',
        'The same skeleton appears in counting prefix matches, removing sub-folders by path segments and finding the longest common prefix across two arrays. Change what each node stores, such as a count, a list or a value sum, and the traversal stays the same.'),
      section('dsa-trie-pitfalls', 'Memory, recursion and when not to use it',
        'Memory is the main cost. A node with a 26-slot array uses about a hundred bytes or more on a 64-bit JVM even when most slots are null, so a million nodes can take a hundred megabytes. Compressed tries (radix trees) merge chains of single-child nodes, and map children help sparse alphabets.',
        'Wildcard search can explode: a pattern of all dots visits every node up to that depth. Stop early when a branch returns true, and bound the depth by the word length. For very deep tries, iterative traversal avoids deep recursion, although word lengths in interview problems are short.',
        'Do not reach for a trie when the problem only needs exact membership; a HashSet is shorter and fast. Also check the alphabet: an array of 26 breaks on uppercase letters or digits unless you map them, which is a common silent bug in submissions.')
    ],
    steps: ['Choose children: int-indexed array for small alphabets, map for large ones', 'Insert each word, creating nodes and marking the end', 'Store extra data per node if the query needs it', 'Walk the query down the trie, branching only for wildcards', 'Return at the first end flag, the stored list or the built answer'],
    code: dsaCode['dsa-trie'],
    problems: problems('dsa-trie'),
    mistakes: [
      'Using a trie when only exact lookups are needed.',
      'Forgetting the end-of-word flag and treating every prefix as a word.',
      'Indexing children with c - \'a\' on input that has uppercase letters or digits.',
      'Recomputing suggestion lists by DFS on every keystroke instead of storing them.',
      'Not stopping the wildcard search as soon as one branch matches.'
    ],
    failures: [
      'An autocomplete service built one 26-slot node per character for millions of product names and ran out of heap; map children and a compressed trie fixed it.',
      'A Replace Words solution returned the longest root instead of the shortest because it kept walking after the first end flag.',
      'A dictionary search with many leading dots timed out because it explored every branch without early exit.'
    ],
    tradeoffs: [
      ['Array children', 'Small fixed alphabet and speed matters.', 'Large or sparse alphabets.', 'HashMap children per node.'],
      ['Trie', 'Prefix queries, autocomplete, wildcard search.', 'Exact membership only.', 'HashSet<String>.'],
      ['Store top-k per node', 'Many keystroke queries on a fixed dictionary.', 'The dictionary changes constantly.', 'DFS from the prefix node on demand.']
    ],
    questions: [
      ['What does a trie node store?', 'Child links for each next character and a flag that marks the end of a word.', 'The path from the root spells the prefix, so the node itself does not store the string. Extra fields, such as a count or a list of suggestions, are added when the problem needs them.', 'Do not store the whole word in every node.',
        ['How many children can a node have?', 'Up to the alphabet size, 26 for lowercase English letters.'],
        ['Why is the end flag needed?', 'Without it you cannot tell the word "car" from the prefix of "card".']],
      ['What is the time complexity of insert and search?', 'O(L) for a word of length L.', 'Each character moves one level down, and the number of stored words does not matter. Building the trie for N words of average length L costs O(N times L).', 'Do not claim O(log N) as for a balanced tree.',
        ['What about memory?', 'O(total characters) nodes in the worst case, each with its child array or map.'],
        ['Is a HashSet lookup faster?', 'Often, for exact matches, because hashing a short string is cheap.']],
      ['How does wildcard search work in LeetCode 211?', 'At a dot, try every non-null child; otherwise follow the single matching child.', 'It is a DFS bounded by the word length and returns true as soon as one path reaches an end flag. The template prints false, true, true, true for pad, bad, .ad and b...', 'Do not expand dots by generating all 26 letters as strings.',
        ['What is the worst case?', 'All dots, which visits every node up to that depth.'],
        ['How do you speed up many searches?', 'Group words by length first, or cache results for repeated patterns.']],
      ['How does Search Suggestions answer each keystroke quickly?', 'Each node stores the first three words, in sorted order, that pass through it.', 'Sorting the products first means the first three inserted through a node are the three smallest. Each keystroke then moves one node and returns its list.', 'Do not run a DFS for every keystroke on a large dictionary.',
        ['What is printed for mouse?', 'mobile, moneypot, monitor for m and mo, then mouse and mousepad for the rest.'],
        ['What if the prefix leaves the trie?', 'Every later keystroke returns an empty list.']],
      ['Explain the binary trie for Maximum XOR (LeetCode 421).', 'Insert numbers bit by bit from the top, then for each number prefer the opposite bit at every level.', 'A 1 in a high bit outweighs all lower bits, so choosing the opposite bit greedily from the top maximises the XOR. Each number costs 31 steps, so the whole run is O(31 times n).', 'Do not compare all pairs in O(n squared) for large inputs.',
        ['What does the template print for [3,10,5,25,2,8]?', '28, from 5 XOR 25.'],
        ['Why 31 bits?', 'The inputs are non-negative ints, so bit 31 is always zero.']],
      ['When is a HashSet better than a trie?', 'When you only need exact membership.', 'A set uses less code and often less memory for short word lists. The trie pays off when prefix questions, ordered traversal or wildcards are part of the problem.', 'Do not build a trie just because the input is strings.',
        ['Can a set answer prefix queries?', 'Only by storing every prefix, which costs much more memory.'],
        ['What about a sorted list?', 'Binary search finds the first word with a prefix in O(L log N), which is a good alternative.']],
      ['How would you reduce trie memory?', 'Use map children for sparse nodes, or compress single-child chains into a radix tree.', 'Most nodes deep in a trie have one child, so compression removes many nodes. For a static dictionary, array-based layouts or minimal automata are even smaller.', 'Do not ignore memory when the dictionary has millions of words.',
        ['What is a radix tree?', 'A trie whose edges can hold strings, created by merging single-child chains.'],
        ['When are 26-slot arrays fine?', 'For interview-sized inputs with lowercase letters only.']],
      ['Scenario: build product search autocomplete for an e-commerce site. Which structure?', 'A trie with the top suggestions stored per node, built from sorted or ranked products.', 'Ranking by popularity instead of alphabetical order means storing the top k by score at each node. Rebuild periodically and serve from memory for low latency.', 'Do not query the database with LIKE prefix on every keystroke.',
        ['How do you handle typos?', 'Add fuzzy matching, such as limited edit distance search over the trie.'],
        ['How do you update rankings?', 'Rebuild the trie on a schedule or update counts along the path.']],
      ['Scenario: block any message containing a word from a banned list of 50,000 roots. Approach?', 'Build a trie of roots and check each message word as in Replace Words.', 'Each word is checked in O(word length) and the first end flag means a banned root matched. For substrings anywhere in the text, Aho-Corasick extends the trie with failure links.', 'Do not loop over 50,000 roots for every word.',
        ['What if words are mixed case?', 'Normalise to lowercase before walking the trie.'],
        ['What is Aho-Corasick?', 'A trie with failure links that finds all dictionary matches in one pass over the text.']],
      ['Scenario: your trie-based solution passes samples but fails with an index exception. What do you check?', 'The alphabet assumption in c - \'a\'.', 'Uppercase letters, digits or spaces give negative or too-large indexes. Map characters explicitly or switch to map children.', 'Do not just widen the array to 128 without checking the input rules.',
        ['How do you find it quickly?', 'Test with the problem constraints, including the full allowed character set.'],
        ['Is a map always safer?', 'Yes for unknown alphabets, at some cost in speed.']]
    ],
    revision: [
      'Node = children plus end-of-word flag; path spells the prefix.',
      'Insert and search are O(L), independent of word count.',
      'Wildcard: branch into all children at a dot, exit early.',
      'Suggestions: store the first three sorted words per node.',
      'Binary trie: follow the opposite bit from the top for maximum XOR.',
      'HashSet for exact lookups; trie for prefixes.'
    ],
    docs: [lc(211, 'Design Add and Search Words Data Structure', 'design-add-and-search-words-data-structure'), lc(1268, 'Search Suggestions System', 'search-suggestions-system'), lc(421, 'Maximum XOR of Two Numbers in an Array', 'maximum-xor-of-two-numbers-in-an-array')]
  }),
  'dsa-union-find': makePage('dsa-union-find', {
    title: 'Union-Find (disjoint set)',
    why: 'Union-Find keeps track of which items are connected as connections arrive, in almost constant time per operation. It solves component counting, cycle detection in undirected graphs, grouping by shared attributes such as emails, and Kruskal\u2019s minimum spanning tree, and it is often shorter than a BFS or DFS solution.',
    visual: 'Several small trees, each with a root that names its group. Union points one root at another; find walks up to the root and, on the way, rewires nodes to point closer to it so the next walk is shorter.',
    sections: [
      section('dsa-union-find-idea', 'The idea: a forest of parent pointers',
        'Each element starts as its own set, with parent[i] = i. find(x) follows parent pointers to the root, which is the representative of the set. union(a, b) finds both roots and, if they differ, points one at the other. Two elements are connected exactly when they have the same root.',
        'Two optimisations make it fast. Union by size or rank attaches the smaller tree under the larger, which keeps trees shallow. Path compression, or the simpler path halving used in the template, makes nodes on a find path point closer to the root. Together, m operations on n elements cost O(m times alpha(n)), where alpha is the inverse Ackermann function and is at most about 4 for any realistic n.',
        'The template also keeps a count of sets, decremented on each successful union, and the size of each root\u2019s tree. Many problems are answered directly from those two numbers without any extra pass.'),
      section('dsa-union-find-patterns', 'Problem shapes in the template',
        'Counting components: Number of Operations to Make Network Connected (LeetCode 1319) needs at least n - 1 cables; if there are enough, the answer is the number of components minus one, because each extra component needs one moved cable. Count Unreachable Pairs (LeetCode 2316) sums, for each component, its size times the number of nodes in components not yet counted.',
        'Constraints as unions: Satisfiability of Equality Equations (LeetCode 990) unions every pair joined by == and then checks that no != pair lies in the same set. Most Stones Removed (LeetCode 947) unions stones that share a row or a column; within a connected group all but one stone can be removed, so the answer is stones minus groups.',
        'Grouping by shared keys: Accounts Merge (LeetCode 721) unions accounts that share an email, using a map from email to the first account that owned it, then collects emails by root and sorts them. Kruskal\u2019s algorithm for Min Cost to Connect All Points sorts edges by weight and keeps an edge only when union returns true.'),
      section('dsa-union-find-pitfalls', 'Pitfalls and when to prefer BFS or DFS',
        'Comparing parent[a] == parent[b] instead of find(a) == find(b) is the classic bug: two nodes can share a root without sharing a direct parent. Union without find, writing parent[a] = b directly, breaks trees and gives wrong components.',
        'Union-Find handles adding connections, not removing them. If edges are deleted, either process the operations in reverse as additions or use a different structure. It also does not give paths; if the question asks for the actual route or shortest distance, use BFS or DFS.',
        'Map non-integer items, such as emails or coordinates, to indices with a HashMap first, or use a map-based parent structure. For recursion-based find with path compression, very deep chains can overflow the stack before compression flattens them; path halving in a loop avoids recursion entirely.')
    ],
    steps: ['Map each item to an index if needed', 'Initialise parent[i] = i, size[i] = 1, sets = n', 'Union the pairs the problem connects', 'find to compare representatives or count sets', 'Answer from sets, sizes or a final grouping by root'],
    code: dsaCode['dsa-union-find'],
    problems: problems('dsa-union-find'),
    mistakes: [
      'Comparing parent pointers instead of roots from find.',
      'Linking nodes directly instead of linking their roots.',
      'Skipping union by size and getting long chains.',
      'Using Union-Find when edges are removed over time.',
      'Forgetting to map emails or coordinates to indices.'
    ],
    failures: [
      'A network audit tool compared parent[a] with parent[b] and reported connected servers as separate segments.',
      'A recursive find without union by size overflowed the stack on a chain of a million nodes before compression kicked in.',
      'An account merge job grouped by the first email only and missed accounts linked through a third account.'
    ],
    tradeoffs: [
      ['Union-Find', 'Connections arrive incrementally and you ask connectivity or counts.', 'You need paths, distances or edge deletions.', 'BFS or DFS on an adjacency list.'],
      ['Path halving in a loop', 'Large inputs and no recursion risk.', 'Clarity matters more and inputs are small.', 'Recursive find with full path compression.'],
      ['Index arrays', 'Items are already 0..n-1.', 'Items are strings or sparse coordinates.', 'HashMap from item to parent.']
    ],
    questions: [
      ['What do find and union do?', 'find returns the root of an element\u2019s set; union links the roots of two sets.', 'Two elements are connected when find gives the same root. union returns false when they already share a root, which is useful for cycle detection.', 'Do not compare parent arrays directly.',
        ['What does each element start as?', 'Its own set, with parent[i] = i.'],
        ['What does the sets counter track?', 'The number of disjoint sets, reduced by each successful union.']],
      ['Why use union by size and path compression?', 'Together they keep trees almost flat, so operations are nearly constant time.', 'Union by size bounds tree height by log n, and compression flattens paths as they are used. The combined cost is O(alpha(n)) per operation, effectively at most 4 or so.', 'Do not claim each operation is strictly O(1).',
        ['What is alpha(n)?', 'The inverse Ackermann function, which grows extremely slowly.'],
        ['Is one optimisation enough?', 'Each alone gives O(log n) amortised; both give the near-constant bound.']],
      ['How does LeetCode 1319 use the set count?', 'With enough cables, the answer is components minus one.', 'n computers need at least n - 1 cables, so fewer means -1. Each extra component needs one moved cable to join the rest, and the template prints 1 for the sample.', 'Do not try to choose which cable to move.',
        ['Why check the cable count first?', 'With fewer than n - 1 cables no arrangement connects everything.'],
        ['Where do spare cables come from?', 'Edges that close cycles, where union returns false.']],
      ['How does Satisfiability of Equality Equations work?', 'Union all equalities, then fail if any inequality has both sides in one set.', 'Equalities are transitive, which is exactly what sets capture. Processing all == before any != is required, because a later equality can connect an earlier inequality.', 'Do not process equations in input order only.',
        ['What does the template print for [a==b, b!=a]?', 'false, because a and b are in the same set.'],
        ['How many elements are there?', '26, one for each lowercase letter.']],
      ['Explain the stones-minus-groups idea in LeetCode 947.', 'Within a group connected by rows and columns, all but one stone can be removed.', 'Removing stones in reverse order of a spanning tree always leaves a stone that shares a row or column with another. So the answer is total stones minus the number of groups, 5 for the sample.', 'Do not simulate removals greedily.',
        ['How are stones connected?', 'By sharing a row or a column with another stone.'],
        ['How does the template avoid O(n squared) pairs?', 'It remembers the first stone seen in each row and column and unions with it.']],
      ['How do you detect a cycle in an undirected graph with Union-Find?', 'If union finds both endpoints already in the same set, the edge closes a cycle.', 'Process edges one by one and report the first edge whose endpoints share a root. This is how Redundant Connection-style problems and Kruskal\u2019s algorithm skip edges.', 'Do not use this for directed graphs.',
        ['What about directed cycles?', 'Use DFS with colours or Kahn\u2019s algorithm.'],
        ['What does union return here?', 'false for an edge inside one set.']],
      ['How does Accounts Merge use Union-Find with strings?', 'Map each email to the first account that had it and union accounts that share an email.', 'After all unions, group emails by the root account, sort them, and prefix the name. Sorting the groups and emails makes the output deterministic, as in the template.', 'Do not union emails by string comparison of names.',
        ['Why not merge by name?', 'Different people can share a name.'],
        ['What is the complexity?', 'O(E alpha(N)) for unions plus O(E log E) for sorting emails.']],
      ['Scenario: a payments team wants to group card accounts that share a phone, email or device. Approach?', 'Union-Find over accounts, unioning through each shared attribute.', 'Map each attribute value to the first account that used it and union later accounts with it. The final roots are the linked groups, which grow as new links arrive.', 'Do not run a full graph search from scratch for every new account.',
        ['How do you handle very common values?', 'Exclude placeholders such as a shared office phone, or the groups become huge.'],
        ['Can groups split later?', 'Not with plain Union-Find; rebuild if links are removed.']],
      ['Scenario: connect offices with the cheapest set of network links. Approach?', 'Kruskal\u2019s algorithm: sort links by cost and keep a link only when union succeeds.', 'Union-Find rejects links that would form a cycle, so the chosen links form a minimum spanning tree. Stop when the set count reaches one.', 'Do not pick the cheapest link per office greedily without checking cycles.',
        ['What is the complexity?', 'O(E log E) for sorting plus near-constant union operations.'],
        ['What is the alternative?', 'Prim\u2019s algorithm with a priority queue, good for dense graphs.']],
      ['Scenario: your component count is wrong on large inputs but right on small ones. What do you check?', 'That you compare roots with find, link roots, and use union by size.', 'Comparing parents or linking non-roots gives wrong groups that small tests may not reveal. Also check integer overflow when multiplying component sizes.', 'Do not add random fixes until a brute-force BFS agrees on random inputs.',
        ['How do you test it?', 'Compare with BFS component counts on random small graphs.'],
        ['Where does overflow appear?', 'In pair counts like 2316, so use long.']]
    ],
    revision: [
      'parent[i] = i; find walks to the root; union links roots.',
      'Union by size plus path compression: near-constant time.',
      'sets counter answers component questions directly.',
      'union returning false means the edge closes a cycle.',
      'Map strings or coordinates to indices first.',
      'No deletions and no paths: use BFS or DFS for those.'
    ],
    docs: [lc(1319, 'Number of Operations to Make Network Connected', 'number-of-operations-to-make-network-connected'), lc(721, 'Accounts Merge', 'accounts-merge'), lc(947, 'Most Stones Removed with Same Row or Column', 'most-stones-removed-with-same-row-or-column')]
  })
};
