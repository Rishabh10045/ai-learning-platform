// DSA Patterns pages (P1, new Index subject approved by Deepak). Each page teaches one pattern, shows a Java 21
// template that solves real LeetCode problems with their sample inputs, and lists verified Medium practice problems.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { dsaCode } from './topic-pages-dsa-code.js';
import { dsaProblems, leetcodeUrl } from './topic-dsa-problems.js';

const api = (cls) => source('Java 21 API · ' + cls, 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/' + cls + '.html');
const lc = (id, title, slug) => source('LeetCode ' + id + ' · ' + title, leetcodeUrl(slug));
const problems = id => dsaProblems[id].map(p => ({ id: p.id, title: p.title, url: leetcodeUrl(p.slug) }));

export const topicPagesDsa = {
  'dsa-two-pointers': makePage('dsa-two-pointers', {
    title: 'Two pointers',
    why: 'Two pointers turns many O(n²) pair and triple searches into O(n) scans, and it appears in almost every Java backend coding round: pair sums, 3Sum, container with most water, partitioning and in-place deduplication. Interviewers watch whether you can explain why moving one pointer never skips the answer.',
    visual: 'Two people walk toward each other from both ends of a sorted line of numbers. If their sum is too small, the person on the left steps forward (only that can increase the sum); if it is too big, the person on the right steps back. They meet in the middle having checked every useful pair.',
    sections: [
      section('dsa-two-pointers-idea', 'The idea: discard a whole row of pairs per step',
        'On a sorted array, compare a[lo] + a[hi] with the target. If the sum is too small, every pair using a[lo] with any index up to hi is also too small, so lo can move right and all those pairs are discarded in one step. If it is too large, hi moves left for the symmetric reason. Each step removes one index, so the scan is O(n) after an O(n log n) sort.',
        'The same reasoning drives Container With Most Water (LeetCode 11): the area is limited by the shorter wall, and moving the taller wall inward can only shrink the width without raising the limit, so you always move the shorter one. Writing this one-sentence argument out loud is what interviewers want to hear.',
        'The template in the example is: lo = 0, hi = n - 1, while (lo < hi) compute, compare and move exactly one pointer (or both on a match). 3Sum (LeetCode 15) wraps it in a loop over the first element after sorting, giving O(n²) instead of O(n³).'),
      section('dsa-two-pointers-variants', 'Same-direction pointers and partitioning',
        'Not all two-pointer problems walk inward. A slow write pointer and a fast read pointer compact an array in place: Remove Duplicates from Sorted Array II keeps at most two copies by comparing a[fast] with a[slow - 2]. String Compression writes the compressed form over the input with the same idea.',
        'Partitioning uses pointers to grow regions. Sort Colors (LeetCode 75) keeps three regions, zeros before lo, twos after hi and ones between, and processes mid once: swap a zero to lo, swap a two to hi without advancing mid (the swapped-in value is unchecked), otherwise advance mid. This is the Dutch national flag algorithm and is the core of quicksort partitioning.',
        'Boats to Save People combines sorting with a greedy pairing: the heaviest person either shares with the lightest or goes alone. Valid Triangle Number fixes the largest side and counts pairs with two pointers. Recognise the signal: sorted input (or sortable without losing the answer) and a question about pairs or partitions.'),
      section('dsa-two-pointers-pitfalls', 'Duplicates, bounds and when not to use it',
        'Duplicates are the most common bug. In 3Sum, skip equal values for the fixed element and, after recording a triple, skip equal values at lo and hi before moving both. Otherwise the output contains repeated triples. The example output [[-1, -1, 2], [-1, 0, 1]] shows each triple once.',
        'Check loop conditions carefully: lo < hi for pairs of distinct indices, mid <= hi for Dutch flag. Use long for sums when values can approach Integer.MAX_VALUE. Clone the input before sorting if the caller\'s array must not change, and mention that sorting costs O(n log n) and may need O(log n) stack.',
        'If the input cannot be sorted because original indices matter (classic Two Sum returns indices of an unsorted array), use a hash map instead: O(n) time and O(n) space. Saying why you chose hashing over two pointers is a quick win in interviews.')
    ],
    steps: ['Sort (or confirm sorted) if order does not matter', 'Place pointers: both ends, or slow/fast from the start', 'Compute and compare with the goal', 'Move the pointer that can only improve the answer', 'Skip duplicates; stop when pointers cross'],
    code: dsaCode['dsa-two-pointers'],
    problems: problems('dsa-two-pointers'),
    mistakes: [
      'Forgetting to skip duplicates in 3Sum and 4Sum.',
      'Moving both pointers when only one should move.',
      'Sorting when the problem needs original indices.',
      'int overflow when summing large values (use long).',
      'Advancing mid after swapping with hi in Dutch flag.'
    ],
    failures: [
      'A 3Sum solution passed samples but returned duplicate triples on [0,0,0,0] because only the outer loop skipped duplicates.',
      '4Sum overflowed int with values near 10^9 and returned a wrong quadruplet; summing in long fixed it.',
      'A candidate sorted the input for Two Sum and returned indices from the sorted copy, which no longer matched the original array.'
    ],
    tradeoffs: [
      ['Sort + two pointers', 'Pair or triple sums where values matter, not positions.', 'Original indices must be returned.', 'Hash map lookup in O(n).'],
      ['In-place slow/fast pointers', 'O(1) extra space required.', 'Readability matters more than memory.', 'Build a new list.'],
      ['Dutch flag partition', 'Three-way grouping in one pass.', 'More than three groups.', 'Counting sort.']
    ],
    questions: [
      ['When does the two-pointer pattern apply?', 'Sorted (or sortable) input and a question about pairs, partitions or in-place compaction.', 'Each move discards many candidate pairs at once. That turns O(n²) into O(n).', 'Do not apply it to unsorted data where order matters.',
        ['What is the cost of sorting first?', 'O(n log n) time, which usually dominates the scan.'],
        ['Give a same-direction example.', 'Removing duplicates in place with a slow write pointer.']],
      ['Why is Two Sum II O(n)?', 'Each step moves one pointer and they never move back.', 'At most n - 1 moves happen before lo meets hi. Each comparison is O(1).', 'Do not nest loops over the sorted array.',
        ['What if no pair exists?', 'The pointers cross and you return an empty result.'],
        ['Does it need extra memory?', 'No, only two indices.']],
      ['How do you avoid duplicate triples in 3Sum?', 'Skip equal values for the fixed element and at lo and hi after a match.', 'Sorting groups duplicates together. Skipping at each level ensures every distinct triple is recorded once.', 'Do not deduplicate afterwards with a set of lists.',
        ['What is the time complexity?', 'O(n²) after sorting.'],
        ['Why not use a HashSet of lists?', 'It works but wastes memory and hides the logic.']],
      ['Why move the shorter wall in Container With Most Water?', 'The shorter wall limits the area, so moving the taller one can never help.', 'Moving inward reduces width. Only a taller replacement for the limiting wall can increase area.', 'Do not try all pairs in O(n²).',
        ['What if both walls are equal?', 'Move either; neither can be part of a larger area with the other.'],
        ['What is the complexity?', 'O(n) time, O(1) space.']],
      ['Prove that two pointers on a sorted array never misses a valid pair.', 'Every discarded pair is provably too small or too large.', 'When the sum is too small, a[lo] with any index up to hi is also too small, so all those pairs are safe to drop. The symmetric argument holds for hi. By induction the answer, if it exists, stays inside [lo, hi].', 'Do not just say "it works on examples".',
        ['What invariant do you state?', 'If a valid pair exists, both its indices lie within lo and hi.'],
        ['Where does sortedness matter?', 'It makes the "all smaller" argument true.']],
      ['How does Dutch national flag partitioning work?', 'Three regions with lo, mid and hi pointers, one pass.', 'Zeros swap to lo and both advance. Twos swap to hi and only hi moves because the incoming value is unchecked. Ones just advance mid.', 'Do not use two separate passes when one is asked.',
        ['Where else is this used?', 'Three-way quicksort partitioning around a pivot.'],
        ['Is it stable?', 'No, equal elements can be reordered.']],
      ['Two pointers or hashing for pair problems?', 'Two pointers when sorted and positions do not matter; hashing when indices matter or sorting is not allowed.', 'Two pointers uses O(1) extra space but needs order. Hashing is O(n) time without sorting but uses O(n) memory. State which constraint decides it.', 'Do not pick one without stating the trade-off.',
        ['What if input is a stream?', 'Hashing, because you cannot sort the future.'],
        ['What if memory is tight?', 'Sort in place and use two pointers.']],
      ['Scenario: find all pairs of seats whose prices sum to a voucher amount in a sorted price list. Approach?', 'Two pointers from both ends, skipping duplicates, collecting each matching pair.', 'Sorted prices allow inward movement. On a match record it and skip equal prices at both ends. Total O(n).', 'Do not use nested loops over thousands of seats.',
        ['What if prices are unsorted?', 'Sort a copy first or use a hash map of counts.'],
        ['How do you return seat ids?', 'Sort pairs of price and id together.']],
      ['Scenario: 4Sum fails on large inputs with wrong answers. What do you check?', 'Integer overflow in the running sum and duplicate skipping at all four levels.', 'Values up to 10^9 overflow int when four are added. Use long for the sum. Check that each of the two outer loops skips duplicates too.', 'Do not blame the judge.',
        ['What complexity does 4Sum have?', 'O(n³) with two outer loops and two pointers.'],
        ['How would you generalise to kSum?', 'Recurse down to the two-pointer base case.']],
      ['Scenario: an interviewer asks for an in-place solution that keeps at most two copies of each value. How?', 'A slow write pointer that accepts a[fast] if it differs from a[slow - 2].', 'The first two elements are always kept. For each later element, compare with the value two positions behind the write pointer. Write and advance when different.', 'Do not allocate a second array when in-place is required.',
        ['Why compare with slow - 2?', 'It is the earliest of the last two kept copies.'],
        ['What does the function return?', 'The new length; the prefix holds the result.']]
    ],
    revision: [
      'Signal: sorted input + pairs/partitions/in-place.',
      'Inward pointers: move the one that can only improve the result.',
      '3Sum = sort + fix one + two pointers, skip duplicates everywhere.',
      'Slow/fast pointers compact arrays in place.',
      'Dutch flag: lo/mid/hi, do not advance mid after swapping with hi.',
      'Need original indices? Use a hash map instead.'
    ],
    docs: [api('Arrays'), lc(15, '3Sum', '3sum'), lc(11, 'Container With Most Water', 'container-with-most-water')]
  }),

  'dsa-sliding-window': makePage('dsa-sliding-window', {
    title: 'Sliding window',
    why: 'Sliding window is the go-to pattern for "longest", "shortest" or "count" questions over contiguous subarrays and substrings. It shows up constantly in Indian product-company rounds: longest substring without repeats, minimum window, anagrams, at most k changes. Interviewers check that you know when the window can shrink safely and that you keep it O(n).',
    visual: 'A camera frame sliding over a film strip. The right edge moves forward one frame at a time to take in more; whenever the frame contains something not allowed, the left edge catches up until the frame is valid again. You note the best frame size you ever saw.',
    sections: [
      section('dsa-sliding-window-variable', 'Variable-size windows: grow right, shrink left',
        'The template: for each right index, add a[right] to the window state (a count, a sum, a map); while the window violates the rule, remove a[left] and advance left; then the window [left, right] is valid, so update the answer. Each index enters once and leaves at most once, so the total work is O(n) even though there is a nested while loop.',
        'Longest Substring Without Repeating Characters (LeetCode 3) keeps the last index of each character and jumps left past the previous occurrence instead of shrinking one step at a time. Max Consecutive Ones III (LeetCode 1004) allows at most k zeros: shrink while zeros > k. Fruit Into Baskets is the same template with "at most two distinct values".',
        'For "shortest window that satisfies" questions, the order flips: shrink while the window is still valid and record the answer inside the shrinking loop. Minimum Size Subarray Sum (LeetCode 209) does this and returns 2 for target 7 on [2,3,1,2,4,3].'),
      section('dsa-sliding-window-fixed', 'Fixed-size windows and frequency counts',
        'When the window length is fixed (k elements, or the length of a pattern), add the incoming element and remove the one that falls out at index right - k. Find All Anagrams in a String (LeetCode 438) and Permutation in String compare a 26-slot count array of the window with the pattern\'s counts; Maximum Number of Vowels in a Substring keeps a running count.',
        'Comparing two 26-element arrays per step is O(26) and fine. For larger alphabets, keep a single "matches" counter that tracks how many characters currently have equal counts, updating it as one character enters and one leaves, which makes each step O(1).',
        'Maximum Points You Can Obtain from Cards is a disguised fixed window: taking k cards from the ends equals leaving a window of n - k cards in the middle with the minimum sum. Spotting such reframings is a senior signal.'),
      section('dsa-sliding-window-limits', 'When a window does not work',
        'Shrinking is only safe when the property is monotonic: if a window is invalid, every larger window containing it is also invalid. Sums of non-negative numbers, counts of distinct characters and number of zeros all behave this way. With negative numbers, a window sum can go up again after shrinking, so the window approach breaks.',
        'For exact sums with negatives (Subarray Sum Equals K), use prefix sums with a hash map instead. For "exactly k distinct" or "exactly k odd numbers", compute atMost(k) - atMost(k - 1) with two windows; Count Number of Nice Subarrays and Binary Subarrays With Sum use this trick.',
        'Longest Repeating Character Replacement (LeetCode 424) keeps the window valid when length - maxFrequency <= k. The max frequency never needs to decrease for the answer to stay correct, a subtle point worth explaining in a senior interview.')
    ],
    steps: ['Identify contiguous range + longest/shortest/count', 'Define window state (counts, sum, last index)', 'Expand right and update state', 'Shrink left while invalid (or while valid for shortest)', 'Update the answer at the right moment'],
    code: dsaCode['dsa-sliding-window'],
    problems: problems('dsa-sliding-window'),
    mistakes: [
      'Using a window when values can be negative.',
      'Updating the answer before the window is valid again.',
      'Moving left backwards when jumping with last-seen indices.',
      'Recomputing the window sum from scratch each step (O(n·k)).',
      'Off-by-one in fixed windows when removing index right - k.'
    ],
    failures: [
      'A minimum-subarray solution used a sliding window on data with negative values and returned lengths that were too large.',
      'Longest Substring jumped left to the last occurrence even when that occurrence was already outside the window, moving left backwards.',
      'An anagram finder rebuilt a HashMap for every window, timing out at 10^5 characters.'
    ],
    tradeoffs: [
      ['Sliding window', 'Non-negative values, monotonic validity.', 'Negative numbers or exact targets.', 'Prefix sums + hash map.'],
      ['Count array of 26', 'Lowercase English letters.', 'Unicode or large alphabets.', 'HashMap counts with a match counter.'],
      ['atMost(k) − atMost(k−1)', 'Exactly-k counting questions.', 'When a direct window is simpler.', 'Prefix counts.']
    ],
    questions: [
      ['What is the sliding window pattern?', 'Maintain a contiguous range with two indices and update it incrementally.', 'The right edge expands, the left edge shrinks to restore validity. Each element is processed at most twice.', 'Do not recompute each window from scratch.',
        ['What is the time complexity?', 'O(n), because left and right each move at most n times.'],
        ['What state is usually kept?', 'A sum, a count array or a map of last indices.']],
      ['Fixed or variable window: how do you tell?', 'A given length k or pattern means fixed; a condition to satisfy means variable.', 'Fixed windows add one and remove one per step. Variable windows shrink with a while loop until valid.', 'Do not force a while loop into a fixed window.',
        ['Give a fixed example.', 'Find All Anagrams, with window length equal to the pattern.'],
        ['Give a variable example.', 'Longest Substring Without Repeating Characters.']],
      ['Why does Longest Substring use max(left, last + 1)?', 'The last occurrence may already be left of the window.', 'Jumping to an old index would move left backwards and include duplicates again. Taking the maximum keeps left monotonic.', 'Do not assume every stored index is inside the window.',
        ['What does the example print for "abcabcbb"?', '3, for the substring "abc".'],
        ['What structure stores last indices?', 'A HashMap or an int array of size 128.']],
      ['How do you find the shortest valid window?', 'Shrink while still valid, recording the length inside the loop.', 'Expanding finds a valid window; shrinking finds the smallest one ending at right. Minimum Size Subarray Sum follows this order.', 'Do not record only after the loop.',
        ['What is returned if nothing is valid?', 'Zero, by convention for LeetCode 209.'],
        ['Why must values be positive?', 'So removing an element never increases the sum.']],
      ['Why does sliding window fail with negative numbers?', 'Validity is no longer monotonic when shrinking.', 'Removing a negative value raises the sum, so a shrunk window can become invalid in the wrong direction. The algorithm may skip correct answers. Prefix sums with hashing handle negatives.', 'Do not apply the template without checking monotonicity.',
        ['Which problem shows this?', 'Subarray Sum Equals K with negative values.'],
        ['What is the replacement complexity?', 'O(n) time and O(n) space with a hash map.']],
      ['How do you count subarrays with exactly k odd numbers?', 'Compute atMost(k) − atMost(k − 1) with two window passes.', 'Counting "at most" is monotonic and easy with a window. The difference leaves exactly k. Each pass is O(n).', 'Do not try to shrink to exactly k directly.',
        ['How does atMost count subarrays?', 'Add right − left + 1 for each right index.'],
        ['Which LeetCode problems use it?', 'Count Number of Nice Subarrays and Binary Subarrays With Sum.']],
      ['Explain the max-frequency trick in Longest Repeating Character Replacement.', 'The window is valid while length − maxFreq ≤ k, and maxFreq never needs to decrease.', 'A stale higher maxFreq only stops the window from shrinking, it never creates a too-long answer. The best answer only grows when a truly higher frequency appears. This keeps the solution O(n).', 'Do not rescan counts on every shrink.',
        ['What is the time complexity?', 'O(n) with a 26-slot count array.'],
        ['Why is that safe?', 'The recorded best length only increases with a real higher frequency.']],
      ['Scenario: find the longest period in booking logs with at most 2 failed payments. Approach?', 'Variable window over the log with a failure counter; shrink while failures exceed 2.', 'This is Max Consecutive Ones III with failures as zeros. Track the best window length. O(n) over the log.', 'Do not test every start and end pair.',
        ['What if the log is a stream?', 'Keep the window state and update the answer as events arrive.'],
        ['How do you return timestamps?', 'Store the best left and right indices.']],
      ['Scenario: detect any permutation of a ticket code inside a long string. How?', 'Fixed window of the code length with character counts compared to the code\'s counts.', 'Slide one character at a time, adding and removing counts. Compare arrays or maintain a match counter. Return true on the first match.', 'Do not generate all permutations.',
        ['What is the complexity?', 'O(n · 26) or O(n) with a match counter.'],
        ['Which LeetCode problem is this?', 'Permutation in String, number 567.']],
      ['Scenario: you take exactly k cards from either end to maximise points. Reframe it.', 'Find the minimum-sum window of n − k cards in the middle and subtract it from the total.', 'Taking from ends leaves one contiguous middle block. A fixed window finds its minimum sum. The answer is total minus that minimum.', 'Do not try all splits by recursion.',
        ['What if k equals n?', 'The answer is the total sum.'],
        ['What is the complexity?', 'O(n) time and O(1) space.']]
    ],
    revision: [
      'Contiguous + longest/shortest/count → window.',
      'Expand right, shrink left while invalid, update answer.',
      'Shortest: record inside the shrinking loop.',
      'Fixed window: add right, remove right − k.',
      'Negatives break windows → prefix sums.',
      'Exactly k = atMost(k) − atMost(k − 1).'
    ],
    docs: [api('HashMap'), lc(3, 'Longest Substring Without Repeating Characters', 'longest-substring-without-repeating-characters'), lc(424, 'Longest Repeating Character Replacement', 'longest-repeating-character-replacement')]
  }),

  'dsa-prefix-hash': makePage('dsa-prefix-hash', {
    title: 'Prefix sums and hashing',
    why: 'Prefix sums answer range-sum questions in O(1) after O(n) setup, and combined with a hash map they count subarrays with a target sum even when values are negative. Hashing also solves grouping and membership problems like Group Anagrams and Longest Consecutive Sequence. Interviewers like these because the brute force is obvious and the optimisation needs one clear insight.',
    visual: 'A running total on a bill. If you write the total after each item, the cost of items 4 to 7 is just total-after-7 minus total-after-3. To find stretches that cost exactly Rs 500, you ask at each line: "have I seen a running total that was exactly 500 less than now?"',
    sections: [
      section('dsa-prefix-hash-sums', 'Prefix sums and range queries',
        'Define prefix[0] = 0 and prefix[i + 1] = prefix[i] + a[i]. Then the sum of a[i..j] is prefix[j + 1] - prefix[i]. Building the array is O(n) and every range query becomes O(1). Range Sum Query 2D extends this to a matrix with inclusion-exclusion over four corners.',
        'Products work the same way with care: Product of Array Except Self (LeetCode 238) multiplies a prefix product from the left by a suffix product from the right, avoiding division (which breaks on zeros). The example prints [24, 12, 8, 6] for [1,2,3,4] using O(1) extra space besides the output.',
        'Use long for prefix sums when n × max value can exceed 2^31. Mention the off-by-one convention you choose (prefix of length n + 1 with a leading zero) before coding; it removes special cases for subarrays that start at index 0.'),
      section('dsa-prefix-hash-counting', 'Counting subarrays with a hash map of prefixes',
        'To count subarrays summing to k, scan once with a running prefix. A subarray ending here sums to k exactly when an earlier prefix equals prefix - k. Keep a HashMap from prefix value to how many times it has occurred, seeded with {0: 1} for subarrays starting at index 0. Subarray Sum Equals K (LeetCode 560) is O(n) this way and works with negatives, unlike a sliding window.',
        'Variations change the key. Contiguous Array (LeetCode 525) maps 0 to -1 so a balanced subarray has sum zero, and stores the first index of each prefix to maximise length. Continuous Subarray Sum and Subarray Sums Divisible by K store prefix modulo k; equal remainders mean the difference is divisible by k. Normalise negative remainders with ((p % k) + k) % k.',
        'Choose what to store by the question: counts for "how many", first index for "longest", last index for "shortest". Saying this rule aloud shows you understand the pattern, not just one problem.'),
      section('dsa-prefix-hash-hashing', 'Hashing for grouping and membership',
        'Group Anagrams uses a canonical key per word: the sorted characters, or a 26-count signature. Words with the same key share a list in a HashMap. Valid Sudoku uses sets per row, column and box to detect repeats in one pass.',
        'Longest Consecutive Sequence (LeetCode 128) puts all values in a HashSet and only starts counting at values whose predecessor is absent, so each run is walked once: O(n) overall, as the example shows returning 4 for [100,4,200,1,3,2]. Sorting would cost O(n log n).',
        'Hash maps give O(1) average operations but have overhead per entry and worst cases with poor hash codes. In Java, prefer getOrDefault and merge for counting, and remember that mutable objects used as keys must not change after insertion.')
    ],
    steps: ['Write prefix[i+1] = prefix[i] + a[i] (leading zero)', 'Range sum = prefix[j+1] − prefix[i]', 'For counting: map prefix → count, seeded {0: 1}', 'Look up prefix − k before inserting the current prefix', 'Use first/last index instead of counts for longest/shortest'],
    code: dsaCode['dsa-prefix-hash'],
    problems: problems('dsa-prefix-hash'),
    mistakes: [
      'Forgetting the {0: 1} seed and missing subarrays that start at index 0.',
      'Inserting the current prefix before looking up, counting empty subarrays.',
      'Negative remainders in modulo problems.',
      'Using division for Product Except Self and breaking on zeros.',
      'int overflow in prefix sums.'
    ],
    failures: [
      'A Subarray Sum Equals K solution undercounted by exactly the subarrays starting at index 0 because the map was not seeded.',
      'A divisible-by-k counter used p % k directly and treated -1 and k-1 as different remainders, giving wrong counts with negative values.',
      'A product-except-self that divided the total product by each element divided by zero on inputs containing zero.'
    ],
    tradeoffs: [
      ['Prefix array', 'Many range queries on a static array.', 'Frequent updates between queries.', 'Fenwick or segment tree.'],
      ['Prefix + HashMap', 'Counting subarrays with exact targets, negatives allowed.', 'Only non-negative values and longest window.', 'Sliding window with O(1) space.'],
      ['HashSet runs', 'Longest consecutive in O(n).', 'Memory is tight and n is small.', 'Sort and scan.']
    ],
    questions: [
      ['What is a prefix sum?', 'An array where prefix[i] is the sum of the first i elements.', 'Range sums become a subtraction of two prefixes. Setup is O(n) and each query O(1).', 'Do not loop over the range for each query.',
        ['Why the leading zero?', 'So ranges starting at index 0 need no special case.'],
        ['What about a 2D matrix?', 'Use inclusion-exclusion over four corner prefixes.']],
      ['How does Group Anagrams use hashing?', 'Words with the same canonical key share a bucket.', 'The key is the sorted letters or a 26-count signature. A HashMap from key to list groups them in one pass.', 'Do not compare every pair of words.',
        ['Which key is faster for long words?', 'The count signature, O(length) instead of O(length log length).'],
        ['What is returned?', 'The map\'s values as a list of groups.']],
      ['How do you count subarrays that sum to k?', 'Running prefix plus a map of prefix counts; add count[prefix − k] at each step.', 'A subarray ending here sums to k when an earlier prefix equals prefix − k. The map is seeded with {0: 1}. One pass, O(n).', 'Do not use a sliding window when values can be negative.',
        ['Why look up before inserting?', 'So the current prefix does not pair with itself as an empty subarray.'],
        ['What does the example return for [1,2,3,-2,2], k = 3?', 'Four subarrays.']],
      ['How does Contiguous Array find the longest balanced subarray?', 'Map 0 to −1 and store the first index of each prefix sum.', 'Equal prefixes at i and j mean the subarray between them sums to zero. Keeping the first index maximises length. Seed with prefix 0 at index −1.', 'Do not store the last index for a longest question.',
        ['What would the last index give?', 'Shorter lengths, useful only for shortest questions.'],
        ['What is the complexity?', 'O(n) time and O(n) space.']],
      ['Explain the modulo trick for divisibility problems.', 'Equal prefix remainders mean the subarray between them is divisible by k.', 'If p_j mod k equals p_i mod k, their difference is a multiple of k. Store counts or first indices by remainder. Normalise negatives with ((p % k) + k) % k.', 'Do not forget negative remainders in Java.',
        ['What does Continuous Subarray Sum add?', 'A minimum length of two, so store first indices.'],
        ['What is special when k is zero?', 'In LeetCode 523, k is at least 1, so it does not arise.']],
      ['Why is Longest Consecutive Sequence O(n)?', 'Each run is counted only from its smallest value.', 'Values whose predecessor exists are skipped. So every element is visited a constant number of times overall. HashSet lookups are O(1) on average.', 'Do not sort unless memory forces it.',
        ['What does the example print?', '4, for the run 1, 2, 3, 4.'],
        ['What is the worst case for hashing?', 'Many collisions, though Java buckets switch to trees.']],
      ['When would you choose a Fenwick tree over prefix sums?', 'When values change between range queries.', 'Prefix arrays need O(n) rebuilds after an update. A Fenwick tree supports point updates and prefix queries in O(log n). Segment trees also handle range updates.', 'Do not rebuild a prefix array after every update.',
        ['What is the space cost?', 'O(n) for the Fenwick tree array.'],
        ['Is it common in interviews?', 'Occasionally for senior roles; prefix sums are far more common.']],
      ['Scenario: count time ranges where net seat bookings minus cancellations equal exactly 10. Approach?', 'Prefix sums of net changes with a hash map of prefix counts.', 'Cancellations make values negative, so windows fail. Count earlier prefixes equal to current − 10. One pass over events.', 'Do not test all O(n²) ranges.',
        ['How do you seed the map?', 'With prefix 0 seen once.'],
        ['What type holds the prefix?', 'long if counts can be large.']],
      ['Scenario: dashboards ask for revenue between any two days, thousands of times. Design it.', 'Precompute a prefix array of daily revenue; each query is one subtraction.', 'Build once per day when data lands. Queries are O(1). If late corrections arrive often, use a Fenwick tree.', 'Do not sum rows per request.',
        ['How do you handle corrections?', 'Rebuild nightly or switch to a Fenwick tree for point updates.'],
        ['Where does this live in SQL?', 'A window function SUM() OVER (ORDER BY day) computes running totals.']],
      ['Scenario: group customer search queries that are anagrams of each other for spam detection. How?', 'Hash each query by a character-count signature and group in a map.', 'Normalise case and spaces first. Signatures make grouping O(total characters). Large groups indicate scripted variations.', 'Do not compare all pairs of queries.',
        ['How do you handle Unicode?', 'Use a map of code point counts instead of a 26-slot array.'],
        ['What about near-anagrams?', 'That needs similarity measures, not exact hashing.']]
    ],
    revision: [
      'prefix[j+1] − prefix[i] = sum(i..j).',
      'Count subarrays = k: map prefix → count, seed {0:1}, look up prefix − k first.',
      'Longest → store first index; shortest → last index.',
      'Divisible by k → equal remainders; normalise negatives.',
      'Product except self = prefix × suffix, no division.',
      'HashSet runs: start only where x − 1 is absent.'
    ],
    docs: [api('HashMap'), lc(560, 'Subarray Sum Equals K', 'subarray-sum-equals-k'), lc(238, 'Product of Array Except Self', 'product-of-array-except-self')]
  }),

  'dsa-binary-search': makePage('dsa-binary-search', {
    title: 'Binary search and search on the answer',
    why: 'Binary search is short to write and easy to get wrong, which is exactly why interviewers like it. Beyond sorted arrays, "binary search on the answer" solves capacity, speed and threshold problems in O(n log range). A single reliable template that you can explain prevents off-by-one bugs under pressure.',
    visual: 'Guessing a number between 1 and 1000 by asking "is it at least 500?" Each answer halves the range, so ten questions are enough. Searching on the answer is the same game where the question is "can Koko finish if she eats 6 bananas an hour?"',
    sections: [
      section('dsa-binary-search-template', 'One template: first index where a condition becomes true',
        'Frame every binary search as finding the first position where a monotonic predicate flips from false to true. With lo as the first candidate and hi one past the last, loop while lo < hi: mid = lo + (hi - lo) / 2; if ok(mid) then hi = mid else lo = mid + 1. When the loop ends, lo is the answer (or hi if nothing is true). The example\'s firstTrue method implements exactly this.',
        'Lower bound (first index with a[i] >= target) and upper bound (first index with a[i] > target) are both this template. Find First and Last Position (LeetCode 34) is two calls: first = lowerBound(target), last = upperBound(target) - 1, as the example prints [3, 4].',
        'Compute mid as lo + (hi - lo) / 2 or (lo + hi) >>> 1 to avoid int overflow. The half-open [lo, hi) convention avoids most off-by-one errors; whichever convention you use, state it and keep it consistent.'),
      section('dsa-binary-search-answer', 'Binary search on the answer',
        'When the question asks for the minimum (or maximum) value that satisfies a feasibility check, and feasibility is monotonic, search the value space instead of an array. Koko Eating Bananas (LeetCode 875): if speed k works, any faster speed works too, so find the first k where total hours <= h. The example returns 4 for piles [3,6,7,11] and h = 8.',
        'Capacity to Ship Packages Within D Days (LeetCode 1011) searches capacity between max(weight) and sum(weights), with a greedy check counting days. Minimum Number of Days to Make m Bouquets searches days. The cost is O(n log range), where range is the size of the answer space.',
        'The hard part is the feasibility function, not the search. Write it as a separate method, test it on one value by hand, and make sure the bounds include the true answer: lo must be a possible answer and hi must be feasible.'),
      section('dsa-binary-search-rotated', 'Rotated arrays, peaks and 2D matrices',
        'In a rotated sorted array (LeetCode 33), at least one half around mid is sorted. Check which half is sorted by comparing a[lo] with a[mid], then decide whether the target lies inside that sorted half. Find Minimum in Rotated Sorted Array compares a[mid] with a[hi] to know which side holds the rotation point.',
        'Find Peak Element uses a local slope: if a[mid] < a[mid + 1], a peak exists to the right, so move lo past mid. The array is not sorted, but the predicate "slope goes down at i" is still monotonic enough to search. Single Element in a Sorted Array searches on index parity.',
        'Search a 2D Matrix treats an m × n matrix with sorted rows (each row starting after the previous ends) as one sorted array of length m·n, mapping index i to (i / n, i % n). Time-Based Key-Value Store uses binary search over timestamps stored per key, the same as a floorEntry on a TreeMap.')
    ],
    steps: ['State the monotonic predicate', 'Choose bounds that surely contain the answer', 'Loop lo < hi with mid = lo + (hi − lo) / 2', 'ok(mid) → hi = mid, else lo = mid + 1', 'Check the result index is valid and matches'],
    code: dsaCode['dsa-binary-search'],
    problems: problems('dsa-binary-search'),
    mistakes: [
      'mid = (lo + hi) / 2 overflowing for large indices.',
      'Mixing inclusive and half-open bounds in one loop.',
      'lo = mid instead of mid + 1, causing infinite loops.',
      'Search-on-answer bounds that exclude the true answer.',
      'Assuming duplicates do not exist in rotated arrays.'
    ],
    failures: [
      'A binary search looped forever on two elements because it set lo = mid with mid rounding down.',
      'A ship-capacity search started lo at 1 instead of max(weight), so the feasibility check accepted capacities that could not carry the heaviest package.',
      'Search in Rotated Sorted Array II timed out logic-wise because duplicates hid which half was sorted; shrinking both ends on equality fixed it.'
    ],
    tradeoffs: [
      ['Binary search on array', 'Sorted static data.', 'Data changes constantly.', 'TreeMap or balanced BST.'],
      ['Search on the answer', 'Monotonic feasibility over a numeric range.', 'Feasibility is not monotonic.', 'DP or greedy.'],
      ['Collections.binarySearch / Arrays.binarySearch', 'Exact-match lookup.', 'Need first or last occurrence among duplicates.', 'Hand-written lower bound.']
    ],
    questions: [
      ['What does binary search need?', 'A monotonic condition over a sorted index or value range.', 'Each comparison discards half the range. That gives O(log n) steps.', 'Do not use it on unsorted data without a monotonic predicate.',
        ['How many steps for a million items?', 'About 20 comparisons.'],
        ['Why use lo + (hi − lo) / 2?', 'It avoids int overflow when lo + hi exceeds the int range.']],
      ['What are lower bound and upper bound?', 'First index with value ≥ target, and first index with value > target.', 'Both use the same first-true template. Their difference is the count of the target.', 'Do not scan linearly from a found index to find edges.',
        ['How do you get the last position?', 'Upper bound minus one.'],
        ['What does Arrays.binarySearch return if missing?', 'A negative value: −(insertion point) − 1.']],
      ['What is binary search on the answer?', 'Searching a numeric range of possible answers with a feasibility check.', 'If a value works, all larger (or smaller) values work too. Find the first value that works. Koko and ship capacity are classic examples.', 'Do not search the input array when the answer is a quantity.',
        ['What is the complexity for Koko?', 'O(n log max(pile)).'],
        ['What bounds for ship capacity?', 'From max(weight) to sum(weights).']],
      ['How do you search a rotated sorted array?', 'Find which half is sorted, then check if the target lies in it.', 'Comparing a[lo] with a[mid] identifies the sorted half. If the target is in its range, search there; otherwise search the other half. O(log n).', 'Do not first find the pivot with a linear scan.',
        ['What changes with duplicates?', 'When a[lo] equals a[mid], shrink lo by one; worst case becomes O(n).'],
        ['What does the example return for target 0?', 'Index 4, where the value 0 sits.']],
      ['Why does the half-open template avoid infinite loops?', 'Each iteration strictly shrinks [lo, hi).', 'mid is always less than hi, so hi = mid shrinks the range. lo = mid + 1 also shrinks it. The loop ends when lo equals hi.', 'Do not write lo = mid with a floor mid.',
        ['When is lo = mid safe?', 'Only with a ceiling mid in a "last true" search.'],
        ['What does lo mean at the end?', 'The first index where the predicate is true, or hi if none.']],
      ['How do you write a good feasibility function?', 'Make it a separate method, greedy and O(n), returning true or false for one candidate.', 'For ship capacity, fill days greedily and count them. Test it by hand on one value before searching. Its monotonicity is what makes the search correct.', 'Do not mix the search and the check in one loop.',
        ['Why is greedy correct inside the check?', 'Packing each day as full as possible never needs more days.'],
        ['How do you prove monotonicity?', 'Show that a larger capacity can always reuse the smaller one\'s plan.']],
      ['How does Find Peak Element work without sorting?', 'Compare a[mid] with a[mid + 1] and move toward the higher side.', 'A higher neighbour guarantees a peak on that side because the boundary is treated as negative infinity. The predicate "a[i] > a[i + 1]" is monotonic enough for the template. O(log n).', 'Do not assume binary search needs sorted data.',
        ['What if several peaks exist?', 'Any peak is accepted.'],
        ['What is the boundary assumption?', 'Positions outside the array are minus infinity.']],
      ['Scenario: find the smallest server count that keeps p99 latency under 200 ms in a simulator. Approach?', 'Binary search on server count with the simulator as the feasibility check.', 'More servers never increase latency, so feasibility is monotonic. Search between a lower and upper bound. Each check runs the simulator once.', 'Do not try every count linearly.',
        ['What if the simulator is noisy?', 'Run it several times per candidate and use a conservative result.'],
        ['What is the number of runs?', 'About log2 of the range, e.g. 10 for 1,000.']],
      ['Scenario: look up the price that was active at a given time for a show. How?', 'Store price changes sorted by timestamp and binary search for the last change ≤ the time.', 'This is Time-Based Key-Value Store. Use a list per show with binary search, or TreeMap.floorEntry. Each lookup is O(log n).', 'Do not scan the full price history.',
        ['Which Java method fits?', 'TreeMap.floorEntry(timestamp).'],
        ['What if the time is before the first change?', 'Return no price or the default.']],
      ['Scenario: your binary search passes small tests but hangs on two-element arrays. Debug it.', 'Check the update rules: lo = mid with a floor mid never moves.', 'Trace lo = 0, hi = 1: mid = 0, and lo = mid leaves the range unchanged. Use lo = mid + 1 or a ceiling mid. Re-test edge cases of size 0, 1 and 2.', 'Do not add an iteration cap as a fix.',
        ['Which inputs should always be tested?', 'Empty, one element, two elements and target at both ends.'],
        ['What convention prevents it?', 'Half-open [lo, hi) with lo = mid + 1.']]
    ],
    revision: [
      'First-true template: while lo < hi; ok(mid) → hi = mid else lo = mid + 1.',
      'mid = lo + (hi − lo) / 2.',
      'Lower/upper bound give first and last positions.',
      'Search on answer: monotonic feasibility, bounds include the answer.',
      'Rotated: find the sorted half, then decide.',
      'Test sizes 0, 1, 2 and both ends.'
    ],
    docs: [api('Arrays'), api('TreeMap'), lc(875, 'Koko Eating Bananas', 'koko-eating-bananas')]
  }),

  'dsa-monotonic-stack': makePage('dsa-monotonic-stack', {
    title: 'Stacks and monotonic stacks',
    why: 'Stacks solve parsing and "nearest greater or smaller" problems in O(n), where naive solutions are O(n²). Daily Temperatures, Next Greater Element, Asteroid Collision, Decode String and Evaluate Reverse Polish Notation all appear often. Interviewers check that you can explain why each element is pushed and popped only once.',
    visual: 'People in a queue at a counter, looking ahead for someone taller. Whenever a tall person arrives, everyone shorter in front of them who was still waiting gets their answer ("the next taller one is this person") and leaves. The ones left waiting are always in decreasing height order.',
    sections: [
      section('dsa-monotonic-stack-basics', 'Plain stacks: parsing and matching',
        'A stack holds unfinished work in last-in, first-out order. Evaluate Reverse Polish Notation pushes numbers and, for an operator, pops two operands and pushes the result. Decode String pushes the current string and repeat count when it sees "[" and combines them on "]". Valid parentheses and Minimum Add to Make Parentheses Valid use the same idea, sometimes with only a counter.',
        'In Java, use ArrayDeque as a stack (push, pop, peek). The legacy Stack class is synchronised and extends Vector, so it is slower and exposes index access you do not want. ArrayDeque does not allow null elements, which is rarely a problem.',
        'Min Stack keeps a second stack (or pairs) with the minimum so far, so getMin is O(1). Asteroid Collision (LeetCode 735) keeps survivors on a stack; a left-moving asteroid destroys smaller right-moving tops, ties destroy both, and the example returns [10] for [10, 2, -5].'),
      section('dsa-monotonic-stack-pattern', 'Monotonic stacks: next greater and next smaller',
        'For "next greater element" questions, keep a stack of indices whose values are decreasing. When a new value is larger than the top, pop: the new index is the answer for the popped one. Then push the new index. Daily Temperatures (LeetCode 739) stores i - j as the wait, giving [1, 1, 4, 2, 1, 1, 0, 0] for the sample.',
        'Each index is pushed once and popped at most once, so the total work is O(n) despite the inner while loop. Store indices rather than values so you can compute distances and still read values from the array.',
        'Variants change the comparison or the direction: an increasing stack gives next smaller elements; scanning from the right gives previous greater ones. For circular arrays (Next Greater Element II), scan 2n positions using i % n and push only during the first pass, as in the example.'),
      section('dsa-monotonic-stack-contribution', 'Contribution counting and harder uses',
        'Sum of Subarray Minimums (LeetCode 907) asks for the sum of min over all subarrays. Instead of enumerating O(n²) subarrays, count for each element how many subarrays have it as the minimum: left[i] × right[i], where left and right are distances to the previous smaller and next smaller elements. The example returns 17 for [3,1,2,4].',
        'Ties need care: use strictly smaller on one side and smaller-or-equal on the other so a subarray with equal minimums is counted once. Taking the result modulo 1e9+7 with long arithmetic avoids overflow.',
        'Remove K Digits greedily pops larger previous digits while removals remain, keeping an increasing stack. Online Stock Span keeps (price, span) pairs and merges spans as it pops. Car Fleet sorts by position and uses a stack of arrival times. Largest Rectangle in Histogram, a Hard problem, is the classic extension.')
    ],
    steps: ['Recognise nearest greater/smaller or matching structure', 'Choose stack contents: indices (usually) or pairs', 'Pick monotonic order: decreasing for next greater', 'Pop while the new value breaks the order, recording answers', 'Push the current index; leftovers have no answer'],
    code: dsaCode['dsa-monotonic-stack'],
    problems: problems('dsa-monotonic-stack'),
    mistakes: [
      'Storing values instead of indices and losing distances.',
      'Using java.util.Stack instead of ArrayDeque.',
      'Double counting equal elements in contribution problems.',
      'Pushing during the second pass of a circular scan.',
      'Forgetting the answer for elements left on the stack.'
    ],
    failures: [
      'A Daily Temperatures solution with nested loops passed samples but timed out on 10^5 decreasing temperatures.',
      'Sum of Subarray Minimums used strict comparisons on both sides and double-counted subarrays with repeated minimum values.',
      'Remove K Digits returned "0200" because leading zeros were not stripped after building the result.'
    ],
    tradeoffs: [
      ['Monotonic stack', 'Nearest greater or smaller for every element.', 'Range min queries for arbitrary ranges.', 'Sparse table or segment tree.'],
      ['ArrayDeque', 'Single-threaded stack or queue.', 'Concurrent access.', 'ConcurrentLinkedDeque.'],
      ['Counter instead of stack', 'Single bracket type matching.', 'Several bracket types or nesting with data.', 'A real stack.']
    ],
    questions: [
      ['Which Java class should you use as a stack?', 'ArrayDeque with push, pop and peek.', 'It is faster than the synchronised legacy Stack class. It is the recommended Deque implementation for stacks and queues.', 'Do not use java.util.Stack in new code.',
        ['Can ArrayDeque hold null?', 'No, it rejects null elements.'],
        ['Is ArrayDeque thread-safe?', 'No, it is for single-threaded use.']],
      ['What is a monotonic stack?', 'A stack whose elements stay in increasing or decreasing order.', 'Elements that break the order are popped and answered. It finds nearest greater or smaller elements in O(n).', 'Do not confuse it with a priority queue.',
        ['Which order finds next greater?', 'A decreasing stack of values.'],
        ['Why store indices?', 'To compute distances and still read values.']],
      ['Why is Daily Temperatures O(n)?', 'Each index is pushed once and popped at most once.', 'The inner while loop pops elements that never return. Total pops are bounded by n.', 'Do not call it O(n²) because of the nested loop.',
        ['What remains on the stack at the end?', 'Days with no warmer future day; their answer stays 0.'],
        ['What space is used?', 'O(n) for the stack in the worst case.']],
      ['How do you handle a circular array for next greater?', 'Scan 2n indices with i % n and push only during the first n.', 'The second pass lets earlier elements find greater values that wrap around. Elements never answered keep −1.', 'Do not concatenate the array physically.',
        ['What does the example print for [1,2,1]?', '[2, -1, 2].'],
        ['What is the complexity?', 'O(n) time, O(n) space.']],
      ['Explain contribution counting in Sum of Subarray Minimums.', 'Each element is the minimum of left × right subarrays, found with monotonic stacks.', 'left is the distance to the previous smaller element and right to the next smaller or equal. Multiply by the value and sum. Asymmetric ties prevent double counting.', 'Do not enumerate all subarrays.',
        ['Why modulo 1e9+7?', 'The sum can exceed 64-bit ranges for large inputs.'],
        ['What is the result for [3,1,2,4]?', '17, matching the LeetCode sample.']],
      ['How does Remove K Digits use a stack?', 'Keep digits increasing; pop larger previous digits while removals remain.', 'A smaller digit earlier makes a smaller number. After the scan, remove remaining digits from the end. Strip leading zeros and return "0" if empty.', 'Do not try all combinations of removals.',
        ['Why remove from the end at the end?', 'The stack is increasing, so the largest digits are last.'],
        ['What is the complexity?', 'O(n) time overall.']],
      ['How would you design Min Stack with O(1) getMin?', 'Store pairs of value and current minimum, or a second stack of minimums.', 'Each push records the minimum including the new value. Pop removes both together. getMin reads the top pair.', 'Do not scan the stack for the minimum.',
        ['How do you save memory?', 'Push to the min stack only when the value is ≤ the current minimum.'],
        ['What about duplicates of the minimum?', 'Use ≤ so each copy is tracked.']],
      ['Scenario: for each day\'s ticket sales, find how many days until sales exceed today. Approach?', 'Daily Temperatures with a decreasing stack of day indices.', 'When a higher day arrives, pop and record the gap. Remaining days get zero. O(n) over the history.', 'Do not compare each day with all later days.',
        ['What if equal sales should count?', 'Pop on ≥ instead of >.'],
        ['How do you return dates?', 'Map indices back to dates after computing.']],
      ['Scenario: parse a nested promo template like 3[ab2[c]]. How?', 'A stack of (string so far, repeat count) pairs; build on "]".', 'Digits build the count, "[" pushes state and resets, letters append, "]" pops and repeats the inner string. This is Decode String. Linear in the output size.', 'Do not use regex replacements in a loop.',
        ['What is the output for 3[ab2[c]]?', 'abccabccabcc.'],
        ['Why StringBuilder?', 'To avoid quadratic string concatenation.']],
      ['Scenario: simulate asteroid collisions for a game with millions of objects. Concerns?', 'Use the O(n) stack algorithm and return survivors from the stack in order.', 'Right-moving asteroids are pushed; left-moving ones fight the top. Ties destroy both. Converting the stack to an array preserves order.', 'Do not simulate time steps.',
        ['Which asteroids never collide?', 'Left-moving ones before any right-moving ones.'],
        ['What does [10, 2, -5] return?', '[10], since 10 destroys −5 after 2 is destroyed.']]
    ],
    revision: [
      'ArrayDeque as stack: push, pop, peek.',
      'Next greater → decreasing stack of indices.',
      'Each index pushed and popped once → O(n).',
      'Circular → scan 2n, push only in first n.',
      'Contribution: left × right with asymmetric ties.',
      'Parsing: push state on open, combine on close.'
    ],
    docs: [api('ArrayDeque'), lc(739, 'Daily Temperatures', 'daily-temperatures'), lc(907, 'Sum of Subarray Minimums', 'sum-of-subarray-minimums')]
  }),

  'dsa-heap': makePage('dsa-heap', {
    title: 'Heaps and top K',
    why: 'Heaps answer "k largest", "k closest", "most frequent" and scheduling questions in O(n log k), and they map directly to production problems like leaderboards, rate-limited job queues and merging sorted streams. Interviewers check that you choose the right heap direction, keep it at size k, and know Java\'s PriorityQueue API and comparator pitfalls.',
    visual: 'A shortlist board with room for only k names. Each new candidate is compared with the weakest name on the board; if the newcomer is better, the weakest is removed and the newcomer goes up. At the end the board holds the top k, and the weakest of them is the kth best.',
    sections: [
      section('dsa-heap-basics', 'PriorityQueue in Java',
        'A binary heap keeps the smallest (min-heap) or largest (max-heap) element at the root with O(log n) insert and remove and O(1) peek. Java\'s PriorityQueue is a min-heap by default; pass Comparator.reverseOrder() or a custom comparator for a max-heap. Building from a collection is O(n); offer and poll are O(log n).',
        'Iterating a PriorityQueue does not return elements in priority order; only repeated poll() does. The example sorts the remaining heap contents before printing the k closest points so the output is deterministic.',
        'Write comparators with Integer.compare or Comparator.comparingInt, not a - b, which can overflow for large or negative values. For pairs, use records or int arrays with a clear comparator, and for ties define a secondary key when the problem demands an order (Top K Frequent Words breaks ties alphabetically).'),
      section('dsa-heap-topk', 'Top K with a size-k heap',
        'To keep the k largest elements, use a min-heap of size k: offer each element and poll when the size exceeds k. The root is then the kth largest (LeetCode 215, the example returns 4). Time is O(n log k) and space O(k), better than sorting when k is small, and it works on streams.',
        'Top K Frequent Elements (LeetCode 347) counts with a HashMap, then keeps a size-k min-heap ordered by count. K Closest Points to Origin (LeetCode 973) keeps a size-k max-heap by squared distance, so the farthest of the current k is evicted first; comparing squared distances avoids sqrt.',
        'Alternatives: Quickselect finds the kth element in O(n) average time but modifies the array and has an O(n²) worst case. Bucket sort by frequency gives O(n) for Top K Frequent because counts are bounded by n. Mention them as follow-ups.'),
      section('dsa-heap-scheduling', 'Scheduling, merging and two heaps',
        'Task Scheduler (LeetCode 621) greedily runs the most frequent available task: a max-heap of remaining counts plus a cooldown queue of tasks waiting until a time. The example simulates AAABBB with n = 2 and returns 8. A counting formula, (maxCount - 1) × (n + 1) + number of tasks with maxCount, gives the same answer faster.',
        'Reorganize String also takes the most frequent character that differs from the last one placed. Find K Pairs with Smallest Sums and Kth Smallest Element in a Sorted Matrix push the first candidate of each row and expand lazily, like merging k sorted lists. Design Twitter merges the latest tweets from followed users with a heap.',
        'Two heaps (a max-heap for the lower half and a min-heap for the upper half) maintain a running median; Furthest Building You Can Reach uses a min-heap of the largest climbs paid with ladders. Heaps are the right tool whenever you repeatedly need the current best among changing candidates.')
    ],
    steps: ['Decide what "best" means and the heap direction', 'Write a safe comparator (Integer.compare)', 'Keep the heap at size k: offer, then poll if too big', 'For scheduling: poll best, process, re-insert when ready', 'Drain with poll() for ordered output'],
    code: dsaCode['dsa-heap'],
    problems: problems('dsa-heap'),
    mistakes: [
      'Using a max-heap of all n elements for top k (O(n log n), O(n) space).',
      'Comparator written as a - b and overflowing.',
      'Expecting iteration order to be sorted.',
      'Wrong heap direction for "k closest" (needs a max-heap of size k).',
      'Forgetting tie-break rules required by the problem.'
    ],
    failures: [
      'A leaderboard used (a, b) -> b.score - a.score; with negative bonus scores the subtraction overflowed and ranks were wrong.',
      'A top-k service sorted ten million rows per request instead of a size-100 heap and used gigabytes of memory.',
      'Top K Frequent Words returned correct words in the wrong order because ties were not broken alphabetically.'
    ],
    tradeoffs: [
      ['Size-k heap', 'Small k, streaming data.', 'k close to n.', 'Sort once.'],
      ['Quickselect', 'One-off kth element in O(n) average.', 'Input must not change, or worst case matters.', 'Heap or sort.'],
      ['Bucket by frequency', 'Counts bounded by n.', 'Arbitrary weights.', 'Heap by count.']
    ],
    questions: [
      ['What is Java\'s default PriorityQueue order?', 'A min-heap by natural ordering.', 'poll() returns the smallest element. Pass a comparator for other orders.', 'Do not assume it is a max-heap.',
        ['How do you make a max-heap?', 'new PriorityQueue<>(Comparator.reverseOrder()).'],
        ['What are offer and poll costs?', 'O(log n) each; peek is O(1).']],
      ['How do you find the kth largest element?', 'Keep a min-heap of size k; its root is the answer.', 'Every element is offered and the smallest is evicted when size exceeds k. Time O(n log k), space O(k).', 'Do not sort the whole array if k is small.',
        ['What does the example return?', '4 for k = 4 on the sample array.'],
        ['What is an O(n) average alternative?', 'Quickselect.']],
      ['Why does K Closest Points use a max-heap?', 'To evict the farthest point among the current k.', 'The root of a size-k max-heap is the worst kept point. A closer new point replaces it. Squared distances avoid sqrt.', 'Do not keep all points in a min-heap.',
        ['Why avoid sqrt?', 'It is slower and adds floating-point error without changing order.'],
        ['What overflow risk exists?', 'Coordinates up to 10^4 squared fit in int, but larger ones need long.']],
      ['Why is iterating a PriorityQueue misleading?', 'The iterator follows the internal array, not priority order.', 'Only repeated poll() yields sorted order. Sort a copy if you need ordered output without draining.', 'Do not print the queue and expect sorted output.',
        ['How do you get sorted output?', 'Poll until empty, or copy into a list and sort.'],
        ['Is PriorityQueue thread-safe?', 'No; PriorityBlockingQueue is.']],
      ['How would you solve Top K Frequent Elements and what are the alternatives?', 'Count with a HashMap, then a size-k min-heap by count; bucket sort is O(n).', 'The heap gives O(n log k). Buckets indexed by frequency give O(n) because frequencies are at most n. Quickselect on counts is another O(n) average option.', 'Do not sort all entries when k is small without saying so.',
        ['When is bucket sort better?', 'When n is large and k is close to n.'],
        ['How are ties handled?', 'Any order unless the problem specifies one.']],
      ['Explain the Task Scheduler greedy.', 'Always run the most frequent available task, idling only when nothing is available.', 'A max-heap gives the most frequent task, and a cooldown queue returns it after n units. Running frequent tasks first minimises idle slots. A formula gives the same result.', 'Do not schedule tasks alphabetically.',
        ['What is the formula?', '(maxCount − 1) × (n + 1) + count of tasks with maxCount, at least the number of tasks.'],
        ['What does AAABBB with n = 2 give?', '8 time units.']],
      ['How do you merge k sorted lists or streams?', 'Push each list\'s head into a min-heap, poll the smallest, push its successor.', 'The heap holds at most k items. Each of N total elements costs O(log k). This is the core of external sorting and log merging.', 'Do not concatenate and sort.',
        ['Which LeetCode problems use it?', 'Find K Pairs with Smallest Sums and Kth Smallest in a Sorted Matrix.'],
        ['What is the total complexity?', 'O(N log k).']],
      ['Scenario: show the top 10 trending movies from a stream of millions of views per hour. Design it.', 'Count views per movie, then keep a size-10 min-heap by count; refresh periodically.', 'Counting uses a HashMap or a streaming counter. The heap gives the top 10 in O(m log 10) over m movies. For very high volume, use approximate counting or Redis sorted sets.', 'Do not sort all movies on every request.',
        ['Which Redis structure fits?', 'A sorted set with ZINCRBY and ZREVRANGE.'],
        ['How do you handle time windows?', 'Bucket counts per minute and sum recent buckets.']],
      ['Scenario: schedule notification jobs so the earliest due job runs first. Which structure?', 'A min-heap keyed by due time, or a DelayQueue in Java.', 'Workers poll the job with the smallest due time. New jobs are offered in O(log n). DelayQueue blocks until the head is due.', 'Do not scan all jobs every second.',
        ['What about multiple servers?', 'Use a shared store like a database or Redis sorted set.'],
        ['How do you avoid duplicate runs?', 'Claim jobs atomically, for example with a lock or status update.']],
      ['Scenario: rearrange a string so no two adjacent characters are equal. Approach?', 'Max-heap by count; place the most frequent character that differs from the last placed.', 'Hold back the just-used character for one step, then return it to the heap. If the top count exceeds (n + 1) / 2, it is impossible. This is Reorganize String.', 'Do not try permutations.',
        ['What is the impossibility test?', 'Any count greater than (n + 1) / 2.'],
        ['What is the complexity?', 'O(n log 26), effectively O(n).']]
    ],
    revision: [
      'PriorityQueue = min-heap; reverseOrder for max.',
      'k largest → min-heap of size k; k closest → max-heap of size k.',
      'Comparators: Integer.compare, never a − b.',
      'Iteration is not sorted; poll() is.',
      'Scheduling: max-heap + cooldown queue.',
      'Merge k sorted: heap of heads, O(N log k).'
    ],
    docs: [api('PriorityQueue'), api('Comparator'), lc(621, 'Task Scheduler', 'task-scheduler')]
  }),

  'dsa-intervals': makePage('dsa-intervals', {
    title: 'Intervals',
    why: 'Interval problems model real scheduling: meeting rooms, show times, seat holds, car pools and calendar bookings. Merge Intervals and Non-overlapping Intervals are among the most asked medium problems. Interviewers check which key you sort by and why, and how you handle touching endpoints.',
    visual: 'Show times on a cinema timeline. Sort them by start and walk left to right: if the next show starts before the current one ends, they overlap and you stretch the block; otherwise you start a new block. To fit the most shows in one screen, always pick the show that ends earliest.',
    sections: [
      section('dsa-intervals-merge', 'Sort by start to merge',
        'Merge Intervals (LeetCode 56): sort by start, then for each interval either extend the last merged interval (if it overlaps: last.end >= cur.start) or append it. Sorting is O(n log n) and the sweep O(n). The example merges [[1,3],[2,6],[8,10],[15,18]] into [[1,6],[8,10],[15,18]].',
        'Insert Interval is the same idea without a full sort: copy intervals ending before the new one, merge all that overlap it, then copy the rest. Interval List Intersections (LeetCode 986) walks two sorted lists with two pointers; the intersection is [max(starts), min(ends)] when non-empty, and the pointer whose interval ends first advances.',
        'Decide whether touching intervals overlap. In Merge Intervals, [1,4] and [4,5] merge because the condition is >=. In Non-overlapping Intervals, [1,2] and [2,3] do not conflict. Read the problem and state the rule before coding.'),
      section('dsa-intervals-greedy', 'Sort by end to keep the most',
        'To keep the maximum number of non-overlapping intervals, sort by end and greedily take each interval that starts at or after the last taken end. Choosing the earliest end leaves the most room for the rest; an exchange argument proves it. Non-overlapping Intervals (LeetCode 435) returns n minus that maximum, 1 for the sample in the example.',
        'Minimum Number of Arrows to Burst Balloons is the same greedy: sort by end, shoot at the current end, and skip all balloons that contain that point. Maximum Number of Events That Can Be Attended adds a min-heap of end days to pick the event finishing soonest each day.',
        'Sorting by start would be wrong here: a long early interval would block many short ones. Explaining why the sort key differs between merging and selecting is a strong interview signal.'),
      section('dsa-intervals-sweep', 'Sweep lines and counting overlaps',
        'For "how many overlap at once" questions, turn each interval into events: +load at start and -load at end, sort events by position, and keep a running total. Car Pooling (LeetCode 1094) checks that the running passenger count never exceeds capacity; the example uses a TreeMap of position deltas. At equal positions, drop-offs must apply before pick-ups, which summing deltas per position achieves.',
        'Meeting rooms questions (minimum rooms needed) use the same sweep, or a min-heap of end times: sort by start, pop all rooms that ended, push the current end, and track the heap size. My Calendar I keeps booked intervals in a TreeMap and checks the floor and ceiling neighbours for overlap in O(log n).',
        'Partition Labels is an interval problem in disguise: each character spans from its first to last occurrence, and the answer merges these spans. Video Stitching and Remove Covered Intervals are further greedy variations on sorted intervals.')
    ],
    steps: ['Clarify whether touching endpoints overlap', 'Merging → sort by start; selecting → sort by end', 'Sweep once, comparing with the last kept interval', 'Concurrency counts → +/− events or a heap of ends', 'Return merged list, count kept, or max concurrency'],
    code: dsaCode['dsa-intervals'],
    problems: problems('dsa-intervals'),
    mistakes: [
      'Sorting by start for maximum non-overlapping selection.',
      'Wrong treatment of touching endpoints.',
      'Mutating input intervals while merging.',
      'Comparator subtraction overflow on large coordinates.',
      'Applying pick-ups before drop-offs at the same position.'
    ],
    failures: [
      'A booking system treated [10:00, 11:00) and [11:00, 12:00) as overlapping and refused back-to-back shows.',
      'An arrow-count solution sorted by start and over-counted arrows on nested balloons.',
      'A merge routine modified the caller\'s interval arrays in place, corrupting a cached schedule.'
    ],
    tradeoffs: [
      ['Sort + sweep', 'Batch questions over all intervals.', 'Online inserts with queries.', 'TreeMap of intervals.'],
      ['Event sweep (+/−)', 'Max concurrency, capacity checks.', 'Need which intervals overlap.', 'Sort by start and compare.'],
      ['Heap of end times', 'Minimum rooms or resources.', 'Only a yes/no capacity check.', 'Difference array.']
    ],
    questions: [
      ['How do you merge overlapping intervals?', 'Sort by start, then extend the last merged interval or append.', 'Overlap means last.end ≥ current.start. One sweep after sorting gives O(n log n).', 'Do not compare every pair.',
        ['Do [1,4] and [4,5] merge?', 'Yes in LeetCode 56, because touching counts as overlap.'],
        ['How do you avoid mutating input?', 'Clone intervals before extending them.']],
      ['How do you find intersections of two sorted interval lists?', 'Two pointers; intersect with max of starts and min of ends.', 'Record the intersection if start ≤ end. Advance the list whose interval ends first. Linear time.', 'Do not test all pairs.',
        ['Why advance the earlier end?', 'It cannot intersect anything later in the other list.'],
        ['What is the complexity?', 'O(m + n) for the two lists.']],
      ['Why sort by end for maximum non-overlapping intervals?', 'Finishing earliest leaves the most room for the rest.', 'An exchange argument shows any optimal set can start with the earliest-ending interval. Repeat greedily. Count removals as n minus kept.', 'Do not sort by start or length.',
        ['What does the example return for the sample?', '1 removal, the interval [1,3].'],
        ['Which other problem uses this greedy?', 'Minimum Number of Arrows to Burst Balloons.']],
      ['How do you count the maximum number of overlapping intervals?', 'Sweep sorted start and end events with a running count.', 'Each start adds and each end subtracts. The maximum running value is the answer. Order ends before starts at equal times if intervals are half-open.', 'Do not check every time unit.',
        ['What is the alternative with a heap?', 'Sort by start and keep a min-heap of end times; its size is the rooms needed.'],
        ['What is the complexity?', 'O(n log n) for sorting.']],
      ['Prove the earliest-end greedy is optimal.', 'Exchange argument: replace the first chosen interval of any optimal solution with the earliest-ending one.', 'The earliest-ending interval ends no later, so it conflicts with nothing the optimal solution keeps later. The count stays the same. Induction on the remaining intervals completes the proof.', 'Do not claim greedy works without a reason.',
        ['Where does the proof fail for sorting by start?', 'A long early interval can block many later ones.'],
        ['Does this generalise to weighted intervals?', 'No, weighted selection needs DP.']],
      ['How does Car Pooling use a sweep?', 'Add passengers at pick-up, subtract at drop-off, check the running load.', 'Positions are sorted with a TreeMap or a difference array of bounded size. Same-position events net out so drop-offs free seats first. Any load above capacity fails.', 'Do not simulate each kilometre with a list of riders.',
        ['When is a difference array better?', 'When positions are small bounded integers, such as up to 1,000.'],
        ['What does the example print for capacity 4?', 'false, because 5 passengers ride between 3 and 5.']],
      ['How would you implement a calendar that rejects double bookings?', 'Keep intervals in a TreeMap by start and check floor and ceiling neighbours.', 'A new [s, e) conflicts if the previous interval ends after s or the next starts before e. Each booking is O(log n). This is My Calendar I.', 'Do not scan all bookings for each insert.',
        ['How do half-open intervals help?', 'Back-to-back bookings do not conflict.'],
        ['What about concurrent requests?', 'Lock per resource or use a database exclusion constraint.']],
      ['Scenario: merge overlapping maintenance windows for a cinema\'s screens before showing a schedule. Approach?', 'Group by screen, sort by start, and merge.', 'Each screen\'s windows merge independently in O(n log n). Touching windows can merge if the business wants continuous blocks. Return the merged list per screen.', 'Do not merge across screens.',
        ['How do you treat time zones?', 'Normalise all times to one zone or instants before merging.'],
        ['What if windows arrive continuously?', 'Insert with the Insert Interval logic or a TreeMap.']],
      ['Scenario: find the minimum number of ushers if each show needs one usher for its duration. Approach?', 'Maximum concurrency of show intervals via sweep or heap of end times.', 'Sort by start and keep a min-heap of end times. Free ushers whose show ended, then assign. The heap\'s maximum size is the answer.', 'Do not assign greedily without freeing finished ushers.',
        ['Which LeetCode pattern is this?', 'Meeting Rooms II, the minimum rooms problem.'],
        ['What if ushers need 10 minutes between shows?', 'Extend each end time by 10 minutes.']],
      ['Scenario: split a string into the most parts so each letter appears in one part. Which pattern?', 'Intervals: each letter spans first to last index; merge spans and cut where they end.', 'Record the last index of each letter. Sweep, extending the current end; when i reaches it, close a part. This is Partition Labels.', 'Do not try all cut positions.',
        ['What is the complexity?', 'O(n) time and O(26) space.'],
        ['Why does it maximise parts?', 'Each cut is made at the earliest possible point.']]
    ],
    revision: [
      'Merge → sort by start; overlap if last.end ≥ start.',
      'Max non-overlapping / arrows → sort by end, greedy.',
      'Intersections → two pointers, advance earlier end.',
      'Concurrency → +/− sweep or heap of ends.',
      'Decide touching-endpoint rules first.',
      'Online booking → TreeMap floor/ceiling.'
    ],
    docs: [api('TreeMap'), lc(56, 'Merge Intervals', 'merge-intervals'), lc(435, 'Non-overlapping Intervals', 'non-overlapping-intervals')]
  }),
