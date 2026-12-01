// SQL & Databases, part D (Dec 2026 gaps): window functions, classic interview queries, and choosing SQL or NoSQL.
import { makePage, section, source } from './topic-pages-format-v2.js';
import { sqlLabs } from './topic-pages-sql-lab.js';
import { sqlCode } from './topic-pages-sql-code.js';

const pg = (title, path) => source('PostgreSQL docs · ' + title, 'https://www.postgresql.org/docs/current/' + path);

export const sqlPagesD = {
  'sql-window': makePage('sql-window', {
    title: 'Window functions',
    why: 'Window functions are the single most useful SQL feature for interview queries: top N per group, ranking with ties, previous and next rows, running totals and moving averages. Interviewers ask the difference between ROW_NUMBER, RANK and DENSE_RANK in almost every SQL round, and senior rounds ask about frames and performance. In real backends they replace slow self joins and correlated subqueries in reports.',
    visual: 'Picture the result rows staying exactly where they are, while a sliding frame looks at neighbouring rows of the same partition and writes one extra value on each row: a rank, the previous amount, or the total so far.',
    sections: [
      section('sql-window-basics', 'OVER, PARTITION BY and ORDER BY',
        'A window function computes a value for each row from a set of related rows, the window, without collapsing rows the way GROUP BY does. The OVER clause defines the window. PARTITION BY splits rows into independent groups, like GROUP BY but keeping every row. ORDER BY inside OVER defines the order within each partition, which ranking and LAG/LEAD need.',
        'Window functions run after WHERE, GROUP BY and HAVING, and before the final ORDER BY and LIMIT. So you cannot filter on a window result in WHERE; wrap the query in a subquery or CTE and filter outside, as in WHERE rn <= 3. You can combine aggregates and windows: SUM(SUM(amount)) OVER (...) computes a running total over grouped daily sums.'),
      section('sql-window-ranking', 'ROW_NUMBER, RANK, DENSE_RANK and NTILE',
        'ROW_NUMBER gives 1, 2, 3, 4 with no ties: two equal salaries still get different numbers, chosen arbitrarily unless you add a tie-breaker like id to the ORDER BY. RANK gives tied rows the same rank and then skips: 1, 2, 2, 4. DENSE_RANK gives ties the same rank without gaps: 1, 2, 2, 3. NTILE(4) splits ordered rows into four nearly equal buckets, useful for quartiles.',
        'Pick the function from the question. "Exactly two rows per department" means ROW_NUMBER with a deterministic tie-breaker. "Everyone with the second highest salary" means DENSE_RANK = 2. "Olympic-style positions" means RANK. Always say what happens on ties; interviewers listen for it.'),
      section('sql-window-offset', 'LAG, LEAD, FIRST_VALUE and running totals',
        'LAG(col, n, default) reads a value from n rows earlier in the partition and LEAD from n rows later. They answer "change since the previous day", "time between orders" and "next status" without a self join. FIRST_VALUE and LAST_VALUE read the first or last row of the frame.',
        'Aggregates become running values when you add ORDER BY to OVER: SUM(amount) OVER (PARTITION BY customer ORDER BY day) is a running total. Without ORDER BY, the window is the whole partition, which gives a per-group total on every row, handy for percentage-of-total columns.'),
      section('sql-window-frames', 'Frames: ROWS versus RANGE, and performance',
        'With ORDER BY, the default frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, which includes all peers with the same ORDER BY value. Two orders on the same day therefore get the same running total, which surprises people. ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW counts physical rows instead. For a moving sum over the last three rows write ROWS BETWEEN 2 PRECEDING AND CURRENT ROW. LAST_VALUE needs an explicit frame ending at UNBOUNDED FOLLOWING, otherwise it returns the current row.',
        'Each distinct window definition usually needs a sort on its PARTITION BY and ORDER BY columns. An index matching (partition columns, order columns) can feed rows already sorted. Reuse one definition with a named WINDOW clause, and filter rows in WHERE before the window runs. Top N per group on a huge table can be faster with a LATERAL subquery that uses an index and LIMIT per group.')
    ],
    steps: ['WHERE and GROUP BY finish first', 'Rows are split by PARTITION BY', 'Each partition is sorted by the OVER ORDER BY', 'The frame is chosen for each row (ROWS or RANGE)', 'The function writes one value per row', 'Outer query filters on the result (rn <= N)'],
    sqlLab: sqlLabs['sql-window'],
    mistakes: [
      'Filtering on a window function in WHERE instead of an outer query.',
      'ROW_NUMBER without a tie-breaker, so results change between runs.',
      'Using RANK when the question asked for distinct salary levels (DENSE_RANK).',
      'Relying on the default RANGE frame and getting equal running totals for tied rows.',
      'LAST_VALUE without an explicit frame, returning the current row.'
    ],
    failures: [
      'A "top 3 sellers per city" widget used ROW_NUMBER without a tie-breaker; sellers with equal sales swapped places on every refresh and support got complaints.',
      'A running balance used the default RANGE frame; two transactions at the same timestamp showed the same balance and the statement looked wrong to customers.',
      'A leaderboard query sorted 80 million rows for each of four different window definitions until they were merged into one named window with a matching index.'
    ],
    tradeoffs: [
      ['Window function for top N per group', 'Moderate partitions and you need all columns of the chosen rows.', 'Huge tables where only a few rows per group are needed.', 'LATERAL subquery with ORDER BY … LIMIT N on an index.'],
      ['LAG/LEAD instead of self join', 'Comparing a row with its neighbour in order.', 'Comparing with a row found by value, not position.', 'Self join or a correlated subquery on the matching key.'],
      ['ROWS frame', 'Running totals and moving sums by physical row.', 'You want all rows with the same value treated as one point.', 'RANGE frame, or GROUPS in PostgreSQL 11+.']
    ],
    questions: [
      ['What is the difference between ROW_NUMBER, RANK and DENSE_RANK?', 'ROW_NUMBER never ties, RANK ties and leaves gaps, DENSE_RANK ties without gaps.', 'For salaries 250, 180, 180, 120, ROW_NUMBER gives 1, 2, 3, 4, RANK gives 1, 2, 2, 4 and DENSE_RANK gives 1, 2, 2, 3. I use ROW_NUMBER with a tie-breaker when I need exactly N rows, and DENSE_RANK when I need everyone at the Nth distinct level. I always say how ties should behave before writing the query.', 'Do not say they are interchangeable.',
        ['How do you make ROW_NUMBER deterministic?', 'Add a unique column such as id as the last ORDER BY key inside OVER.'],
        ['What does NTILE(4) do?', 'It splits the ordered partition into four buckets of nearly equal size, numbered 1 to 4.']],
      ['How is a window function different from GROUP BY?', 'GROUP BY collapses rows into one per group; a window function keeps every row and adds a computed value.', 'With GROUP BY dept_id I get one row per department. With AVG(salary) OVER (PARTITION BY dept_id) I keep every employee row and see the department average next to it. That makes comparisons like "salary minus department average" a single pass.', 'Do not claim window functions replace GROUP BY in every case.',
        ['Can you use both in one query?', 'Yes, windows run after grouping, so SUM(SUM(x)) OVER (ORDER BY day) gives a running total of daily sums.'],
        ['Why can WHERE not reference a window function?', 'WHERE is evaluated before window functions, so filter in an outer query.']],
      ['How do you get the top 3 rows per group?', 'ROW_NUMBER() OVER (PARTITION BY group ORDER BY metric DESC, id) in a subquery, then keep rn <= 3.', 'The window numbers rows within each group, and the outer query filters on the number. I choose ROW_NUMBER for exactly three rows or DENSE_RANK if ties at the third place should all appear. On very large tables I also consider a LATERAL subquery with an index and LIMIT 3 per group.', 'Do not try to do it with GROUP BY and MAX alone.',
        ['What index helps?', 'One on (group_column, metric DESC), so each partition can be read in order.'],
        ['What if the interviewer wants ties included?', 'Use DENSE_RANK or RANK and filter on that instead of ROW_NUMBER.']],
      ['What do LAG and LEAD do?', 'They read a column from an earlier or later row in the same partition order.', 'LAG(amount) OVER (PARTITION BY customer ORDER BY day) returns the previous order amount, NULL for the first row unless I pass a default. LEAD does the same forward. They replace self joins for day-over-day change, gaps between events and status transitions.', 'Do not forget PARTITION BY, or you compare across different customers.',
        ['How do you avoid NULL on the first row?', 'Pass a default: LAG(amount, 1, 0) OVER (...).'],
        ['How would you compute the percentage change from the previous day?', '(value - LAG(value)) * 100.0 / LAG(value), guarding against division by zero with NULLIF.']],
      ['What is a window frame and what is the default?', 'The subset of partition rows used for each row; with ORDER BY the default is RANGE from the start to the current row and its peers.', 'Because the default is RANGE, rows with the same ORDER BY value are peers and get the same running total. If I want row-by-row totals I write ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW. Without ORDER BY, the frame is the whole partition.', 'Do not assume the default frame counts physical rows.',
        ['Why does LAST_VALUE often return the current row?', 'The default frame ends at the current row; specify ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING.'],
        ['What does GROUPS mode do?', 'It counts peer groups instead of rows or values, supported in PostgreSQL 11 and later.']],
      ['How do window functions perform and how do you tune them?', 'They usually need a sort per distinct window; indexes, fewer window definitions and early filtering help.', 'The executor sorts by PARTITION BY and ORDER BY columns, so an index on those columns can avoid the sort. I reuse one named WINDOW for several functions and filter rows in WHERE first. For top N over huge tables, a LATERAL query that reads N index entries per group can beat ranking every row.', 'Do not add a window function to a query that already returns millions of rows to the client.',
        ['What is the WINDOW clause?', 'A named window definition, such as WINDOW w AS (PARTITION BY dept_id ORDER BY salary DESC), reused by several functions.'],
        ['How do you spot an expensive sort?', 'EXPLAIN ANALYZE shows a Sort node with external merge or disk usage when work_mem is too small.']],
      ['How would you compute a 7-day moving average of daily revenue?', 'Aggregate per day, then AVG over a frame of the current and 6 preceding days.', 'First GROUP BY day to get daily revenue, filling missing days with generate_series so each row is one calendar day. Then AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW). If days can be missing and I cannot fill them, a RANGE frame with an interval offset uses time instead of row count.', 'Do not use ROWS over raw orders; that averages the last 7 orders, not 7 days.',
        ['Does RANGE with an interval work in PostgreSQL?', 'Yes, since PostgreSQL 11 you can write RANGE BETWEEN INTERVAL \'6 days\' PRECEDING AND CURRENT ROW on a date or timestamp.'],
        ['Why fill missing days?', 'Otherwise a 7-row frame can span more than 7 calendar days.']],
      ['Scenario: product wants a leaderboard showing each user\u2019s rank and the gap to the user above.', 'RANK for the position and LAG over the same order for the score above.', 'I compute RANK() OVER (ORDER BY score DESC) and LAG(score) OVER (ORDER BY score DESC) - score as the gap, in one named window. Ties share a rank, which is what users expect in a leaderboard. For millions of users I precompute it periodically or keep a Redis sorted set for live ranks.', 'Do not compute ranks in Java by loading every user.',
        ['How do you show one user\u2019s rank cheaply?', 'Count users with a higher score using an index on score, or use ZREVRANK in Redis.'],
        ['What does the first user\u2019s gap show?', 'NULL, because there is nobody above; display a dash.']],
      ['Scenario: a customer statement shows the same running balance for two transactions at the same second. Fix it.', 'Use a ROWS frame and a unique tie-breaker in the ORDER BY.', 'The default RANGE frame treats both transactions as peers, so both include each other in the sum. I change the window to ORDER BY created_at, id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, which gives a different balance per row in a stable order. I add a test with two same-second transactions.', 'Do not round timestamps differently to hide it.',
        ['Why add id to the ORDER BY?', 'It makes the order deterministic, so the statement is the same on every run.'],
        ['Should the balance be stored instead?', 'For a ledger, store an immutable running balance per entry written in order; compute views from it.']],
      ['Scenario: a report must flag orders where the amount dropped more than 50 percent from the customer\u2019s previous order.', 'LAG over customer and order date, then filter in an outer query.', 'I compute prev_amount = LAG(amount) OVER (PARTITION BY customer_id ORDER BY created_at, id) in a CTE. The outer query keeps rows where prev_amount IS NOT NULL AND amount < prev_amount * 0.5. An index on (customer_id, created_at) lets the database read each customer\u2019s orders in order.', 'Do not compare with the overall previous order of any customer.',
        ['How would you include the drop percentage?', 'Compute (prev_amount - amount) * 100.0 / prev_amount in the outer SELECT.'],
        ['What if refunds have negative amounts?', 'Filter them out or handle them explicitly before computing the change.']]
    ],
    revision: [
      'Window = value per row from related rows; rows are not collapsed.',
      'ROW_NUMBER 1,2,3,4 · RANK 1,2,2,4 · DENSE_RANK 1,2,2,3.',
      'Top N per group: ROW_NUMBER in a subquery, then WHERE rn <= N.',
      'LAG/LEAD read previous/next rows; always PARTITION BY the entity.',
      'Default frame with ORDER BY is RANGE (peers share values); use ROWS for row-by-row.',
      'Filter in an outer query; index (partition, order) columns; reuse a named WINDOW.'
    ],
    docs: [pg('Window functions tutorial', 'tutorial-window.html'), pg('Window function calls and frames', 'sql-expressions.html#SYNTAX-WINDOW-FUNCTIONS'), pg('Window functions list', 'functions-window.html'), source('SQLite docs · Window functions', 'https://www.sqlite.org/windowfunctions.html')]
  }),

  'sql-query-practice': makePage('sql-query-practice', {
    title: 'Classic SQL interview queries',
    why: 'Indian product and service companies alike ask a small set of SQL problems again and again: Nth highest salary, top N per department, duplicates and deleting them, employees earning more than their manager, consecutive days, second purchase and gaps and islands. You are expected to write them on a whiteboard, explain ties and NULLs, and offer a second approach. This page drills those exact patterns on one shared schema you can run.',
    visual: 'Picture a toolbox with five tools: GROUP BY with HAVING for duplicates, DENSE_RANK for "Nth", ROW_NUMBER for "top N per group", a self join for "compare with my manager", and "value minus row number" for streaks. Each classic question picks one or two tools.',
    sections: [
      section('sql-practice-nth', 'Nth highest salary and top N per group',
        'The cleanest answer for "Nth highest salary" is DENSE_RANK() OVER (ORDER BY salary DESC) in a subquery and WHERE r = N, because it handles ties: if two people share the highest salary, the second highest is the next distinct value. Without window functions, SELECT DISTINCT salary ... ORDER BY salary DESC LIMIT 1 OFFSET N-1 works in PostgreSQL, MySQL and SQLite. A third classic is the correlated count: the salary where exactly N-1 distinct salaries are higher, which is slow on big tables but shows understanding.',
        'Say what to return when N is larger than the number of distinct salaries: the LeetCode version expects NULL, which you get by wrapping the query as a scalar subquery: SELECT (SELECT ... ) AS nth. For top N per group, ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, id) and rn <= N returns exactly N rows per group; use DENSE_RANK if ties at the boundary should all be returned.'),
      section('sql-practice-dupes', 'Duplicates: find them, keep one, prevent them',
        'Finding duplicates is GROUP BY the business key HAVING COUNT(*) > 1. To see the actual rows, join back or use COUNT(*) OVER (PARTITION BY email). To delete all but one, keep the smallest id: DELETE FROM customers c WHERE EXISTS (SELECT 1 FROM customers k WHERE k.email = c.email AND k.id < c.id). Another common form is ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) and deleting rows with rn > 1 by id.',
        'In production, run the SELECT version first, count rows, delete in batches, and then add a UNIQUE constraint (or a unique index on lower(email)) so duplicates cannot come back. The constraint is the real fix; the cleanup is only a one-time repair. In PostgreSQL, CREATE UNIQUE INDEX CONCURRENTLY avoids blocking writes on a live table.'),
      section('sql-practice-islands', 'Gaps and islands: streaks and consecutive days',
        'For "longest login streak" or "users active three days in a row", number each user\u2019s days with ROW_NUMBER() ordered by day and subtract it from the day. Consecutive days produce the same difference, so that difference is a group key for each island. GROUP BY user and that key, then MIN, MAX and COUNT give each streak. With real DATE columns in PostgreSQL you subtract an integer: login_date - (ROW_NUMBER() OVER (...))::int.',
        'Gaps are the inverse: LEAD(day) OVER (PARTITION BY user ORDER BY day) - day > 1 marks a gap after a row. Before applying the trick, remove duplicate days per user with DISTINCT or the primary key, because two logins on one day break the arithmetic.'),
      section('sql-practice-others', 'Other favourites and how to answer them',
        'Employees earning more than their manager is a self join: employees e JOIN employees m ON m.id = e.manager_id WHERE e.salary > m.salary. Customers who never ordered is an anti join with NOT EXISTS. A customer\u2019s second order is ROW_NUMBER per customer ordered by date, then rn = 2. Department with the highest average salary is GROUP BY with ORDER BY AVG(salary) DESC LIMIT 1, or a rank over the grouped result if ties matter.',
        'A good interview answer has a routine: restate the question, clarify ties, NULLs and the expected output when no row matches, write the query step by step with CTEs, and then mention the index that makes it fast. For example, top N per department wants an index on (dept_id, salary DESC). Running each query against a tiny dataset, like the lab below, catches most mistakes before the interviewer does.')
    ],
    steps: ['Restate the question and the result grain', 'Clarify ties, NULLs and "no row" output', 'Pick the tool: DENSE_RANK, ROW_NUMBER, GROUP BY/HAVING, self join or streak trick', 'Write it as CTE steps', 'Run it on a tiny dataset and check edge rows', 'Name the supporting index'],
    sqlLab: sqlLabs['sql-query-practice'],
    mistakes: [
      'Using MAX(salary) < MAX(salary) style nesting that breaks for N > 2.',
      'Using ROW_NUMBER for "Nth highest salary" and returning a duplicate value instead of the next distinct one.',
      'Deleting duplicates without a deterministic rule for which row to keep.',
      'Applying the streak trick before removing duplicate days.',
      'Forgetting to say what is returned when N exceeds the number of rows.'
    ],
    failures: [
      'A dedupe script kept "any one" row per email using a non-deterministic subquery; on the second run it deleted the rows it had kept the first time, losing order history.',
      'A rewards job counted "7-day streaks" without removing double logins on the same day and paid cashback to users who had logged in twice on fewer days.',
      'A salary report used ROW_NUMBER for the second-highest band; two employees with the top salary meant the "second band" showed the top salary again.'
    ],
    tradeoffs: [
      ['DENSE_RANK for Nth highest', 'Window functions are available and ties must collapse to distinct values.', 'Very old MySQL (before 8.0).', 'DISTINCT … ORDER BY … LIMIT 1 OFFSET N-1.'],
      ['EXISTS-based duplicate delete', 'Any database; keeps the lowest id deterministically.', 'Very large tables in one statement.', 'ROW_NUMBER to collect ids, then delete in batches.'],
      ['Value minus ROW_NUMBER for islands', 'Consecutive integers or dates per entity.', 'Irregular gaps where "consecutive" means within N minutes.', 'LAG to mark breaks, then a running SUM of break flags as the group id.']
    ],
    questions: [
      ['How do you find the second highest salary?', 'DENSE_RANK over salary descending and keep rank 2, or DISTINCT with LIMIT 1 OFFSET 1.', 'I use SELECT DISTINCT salary FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) r FROM employees) t WHERE r = 2, which handles ties at the top. Without window functions, SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1 does the same. If there is no second salary I wrap it as a scalar subquery so it returns NULL.', 'Do not use ROW_NUMBER, which can return the top salary again on ties.',
        ['How do you generalise to N?', 'Use r = N, or OFFSET N - 1 in the LIMIT form.'],
        ['What is the classic query with MAX?', 'SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees), which only works for N = 2.']],
      ['How do you find duplicate emails?', 'GROUP BY email HAVING COUNT(*) > 1.', 'Grouping by the business key and keeping groups with more than one row lists every duplicated email with its count. To see the rows themselves, I use COUNT(*) OVER (PARTITION BY email) and keep rows where it is above one. I normalise the key, such as lower(trim(email)), when the business treats case variants as the same.', 'Do not search for duplicates by comparing every row with every other row in Java.',
        ['How do you show which id would be kept?', 'Add MIN(id) AS keep_id to the grouped query.'],
        ['How do you prevent new duplicates?', 'Add a UNIQUE constraint or unique index on the normalised email.']],
      ['How do you delete duplicates and keep one row?', 'Delete every row for which a row with the same key and a smaller id exists.', 'DELETE FROM customers c WHERE EXISTS (SELECT 1 FROM customers k WHERE k.email = c.email AND k.id < c.id) keeps the lowest id per email deterministically. I run it as a SELECT first, back up or archive the rows, and delete in batches on large tables. Then I add a unique constraint so the cleanup never has to run again.', 'Do not delete with a rule that is not deterministic.',
        ['How would you do it with ROW_NUMBER?', 'Number rows per email ordered by id in a CTE and delete the ids where rn > 1.'],
        ['What about child rows that reference the duplicates?', 'Repoint foreign keys to the kept id before deleting, inside the same transaction.']],
      ['How do you find employees who earn more than their manager?', 'Self join employees to employees on manager_id and compare salaries.', 'I alias the table twice: employees e JOIN employees m ON m.id = e.manager_id WHERE e.salary > m.salary. The inner join naturally skips people with no manager. An index on manager_id helps when the table is large.', 'Do not use a correlated subquery when a simple self join expresses it.',
        ['How do you list managers with no direct reports?', 'NOT EXISTS (SELECT 1 FROM employees r WHERE r.manager_id = m.id).'],
        ['How do you count direct reports per manager?', 'GROUP BY manager_id on the employees table, joined to the managers for names.']],
      ['How do you return the top 2 earners in each department?', 'ROW_NUMBER partitioned by department, ordered by salary and a tie-breaker, keeping rn <= 2.', 'The window numbers employees per department from highest salary, and the outer query keeps the first two. If ties at the second place should all appear I switch to DENSE_RANK and keep <= 2. An index on (dept_id, salary DESC) supports it.', 'Do not use LIMIT 2 on the whole table; that gives two rows overall.',
        ['What if the interviewer says no window functions?', 'Use a correlated count: keep employees where fewer than 2 colleagues in the department earn more.'],
        ['Which departments should appear with fewer than two people?', 'They appear with however many rows they have; say this when clarifying.']],
      ['How do you find users who logged in on three consecutive days?', 'Use the gaps-and-islands trick: day minus ROW_NUMBER is constant within a streak.', 'I number each user\u2019s distinct login days with ROW_NUMBER ordered by day and subtract it from the day. Consecutive days share the same difference, so grouping by user and that difference gives each streak with COUNT(*). Keeping groups with COUNT(*) >= 3 answers the question.', 'Do not forget to remove duplicate days per user first.',
        ['How do you find the longest streak per user?', 'Compute streak lengths per group, then take MAX per user or rank them.'],
        ['How else can you do it?', 'LAG(day, 2) OVER (PARTITION BY user ORDER BY day) = day - 2 means the last three days were consecutive.']],
      ['How do you find each customer\u2019s second order?', 'ROW_NUMBER per customer ordered by order date and id, keeping rn = 2.', 'I number orders per customer by time with a unique tie-breaker and keep row 2. Customers with only one order naturally disappear, which I confirm is expected. The same pattern gives first purchase, latest status or the Nth event per entity.', 'Do not use OFFSET 1 per customer in a loop from Java.',
        ['How do you compute days between first and second order?', 'Use LEAD(day) over the same window on the first row, or join rn = 1 and rn = 2.'],
        ['What index helps?', 'An index on orders(customer_id, created_at, id).']],
      ['Scenario: write a query for the department with the highest average salary, handling ties.', 'Aggregate per department, rank the averages with RANK and keep rank 1.', 'I compute AVG(salary) per dept_id in a CTE and then RANK() OVER (ORDER BY avg_salary DESC). Keeping rank 1 returns every department tied for the top, which ORDER BY ... LIMIT 1 would hide. I join departments for the name and decide whether unassigned employees count.', 'Do not use LIMIT 1 without mentioning ties.',
        ['Should the average be rounded?', 'Round only for display; compare on the exact value.'],
        ['How would you exclude departments with fewer than 3 people?', 'Add HAVING COUNT(*) >= 3 in the aggregation CTE.']],
      ['Scenario: a signup bug created duplicate customer rows with orders on both. Clean it up safely.', 'Pick a survivor per email, repoint child rows, delete the rest, then add a unique constraint.', 'I build a mapping of duplicate id to survivor id (lowest id per lower(email)), then in one transaction per batch update orders to the survivor and delete the duplicates. I verify counts before and after, keep the mapping table for audit and add a unique index on lower(email) concurrently. The signup code then handles the unique violation as "account exists".', 'Do not delete duplicates first and lose their orders.',
        ['Why keep the mapping table?', 'It lets support and audits explain where data went and enables a rollback.'],
        ['How do you stop the race that created duplicates?', 'Rely on the unique index and map the violation to 409, not on a check-then-insert in Java.']],
      ['Scenario: find gaps in invoice numbers for an audit.', 'Use LEAD to compare each number with the next one and report where the difference is above one.', 'I select number, LEAD(number) OVER (ORDER BY number) AS next and keep rows where next - number > 1, reporting the range number + 1 to next - 1. For a full list of missing numbers I join with generate_series over the range. An index on the invoice number makes the ordered scan cheap.', 'Do not assume sequences are gapless; rolled-back transactions consume sequence values.',
        ['Why do database sequences have gaps?', 'Sequence values are not rolled back, and some are cached per session and lost on restart.'],
        ['How would you guarantee gapless invoice numbers?', 'Allocate them from a counter row updated in the same transaction, accepting the serialisation cost.']]
    ],
    revision: [
      'Nth highest: DENSE_RANK = N, or DISTINCT … LIMIT 1 OFFSET N-1; NULL when missing.',
      'Top N per group: ROW_NUMBER (exact N) or DENSE_RANK (include ties).',
      'Duplicates: GROUP BY key HAVING COUNT(*) > 1; delete where a smaller id exists.',
      'Fix duplicates for good with a UNIQUE constraint.',
      'Islands: day − ROW_NUMBER is constant within a streak; dedupe days first.',
      'Self join for manager comparisons; NOT EXISTS for "never ordered".'
    ],
    docs: [pg('Window functions', 'functions-window.html'), pg('LIMIT and OFFSET', 'queries-limit.html'), pg('DELETE', 'sql-delete.html'), source('LeetCode SQL 50 study plan', 'https://leetcode.com/studyplan/top-sql-50/')]
  }),

  'sql-nosql': makePage('sql-nosql', {
    title: 'Choosing SQL or NoSQL: MongoDB, Cassandra, DynamoDB',
    why: 'Every system design round has a "which database and why" moment, and many Java interviews ask "SQL or NoSQL?" directly. A 5-year answer goes beyond "NoSQL scales": it names the data model, the access patterns, the consistency and transaction guarantees, and the operational cost. Picking the wrong store is one of the most expensive mistakes to undo later.',
    visual: 'Picture four shelves. PostgreSQL: tidy tables joined by keys. MongoDB: one folder per order holding the whole document. Cassandra: rows grouped in partitions, sorted inside, spread around a ring. DynamoDB: items located by a partition key and sorted by a sort key, with no joins.',
    sections: [
      section('sql-nosql-models', 'Four data models and what they are good at',
        'Relational databases such as PostgreSQL and MySQL store normalised tables, enforce constraints and foreign keys, run ad-hoc queries with joins and aggregates, and provide multi-row ACID transactions. They are the default for systems of record: payments, bookings, inventory, user accounts. Modern PostgreSQL also handles JSON documents (jsonb with GIN indexes), so a little schema flexibility does not require a different database.',
        'Document stores such as MongoDB store JSON-like documents; an order and its items can live in one document, read and written in one operation. They suit aggregates that are read and written together and fields that vary between records. MongoDB supports secondary indexes, an aggregation pipeline and, since 4.0, multi-document transactions, but cross-document joins ($lookup) are limited compared with SQL.',
        'Wide-column stores such as Apache Cassandra partition data by a partition key across a ring of nodes with replication and tunable consistency (ONE, QUORUM, ALL per request). Inside a partition, rows are sorted by clustering columns, so "the last 50 messages of a chat" is one sequential read. They are built for very high write rates and multi-datacentre availability, at the cost of designing one table per query. Key-value and key-document services such as Amazon DynamoDB locate items by a partition key and optional sort key, scale automatically, and offer strongly consistent reads on request plus transactions across up to 100 items.'),
      section('sql-nosql-access', 'Design from access patterns, not entities',
        'In a relational database you model entities and relationships, then write any query you need later. In Cassandra and DynamoDB you list the queries first and design keys so each query reads one partition in order. "Orders of a customer, newest first" becomes partition key customer_id and sort key created_at descending. A query the key does not support, such as "orders by status across all customers", needs another table, a secondary index (a GSI in DynamoDB) or a stream into a search engine.',
        'Denormalisation is normal in NoSQL: you duplicate data so reads need no joins, and you accept that updates must touch several copies. That is cheap when data is append-mostly (events, messages, metrics) and painful when it changes often and must stay consistent (prices, balances). Hot partitions are the classic failure: one celebrity user or one flash-sale product sends all traffic to one partition, so keys must spread load.'),
      section('sql-nosql-consistency', 'Consistency, transactions and the CAP trade-off',
        'PostgreSQL on one primary gives serialisable transactions if you ask for them and strong consistency for reads on the primary; replicas lag. Cassandra lets each request choose: writing and reading at QUORUM on a replication factor of 3 gives read-your-writes for that pair, while ONE is faster and may return stale data. Cassandra has lightweight transactions (IF NOT EXISTS) using Paxos for compare-and-set, which are much slower than normal writes.',
        'DynamoDB reads are eventually consistent by default and strongly consistent on request for tables and local secondary indexes (global secondary indexes are always eventually consistent). MongoDB lets you choose write concern and read concern, such as majority. The interview point: "NoSQL means eventual consistency" is too simple; each store gives specific knobs, and you choose them per operation.'),
      section('sql-nosql-decide', 'A decision checklist',
        'Start with PostgreSQL unless a requirement rules it out. Reasons to add or choose something else: write volume beyond what one primary plus partitioning can handle, global multi-region writes with high availability, a huge append-only time series with simple key lookups, documents that are always read whole and vary a lot, or a fully managed serverless table with predictable key-based access. Many real systems are polyglot: PostgreSQL for orders, Redis for caching, Elasticsearch for search and Cassandra or DynamoDB for event history.',
        'Count the hidden costs: new operational skills, backups and restores, data migration tools, no ad-hoc analytics without an export pipeline, and duplicated data to keep in sync. In an interview, state the access patterns and scale numbers, pick the store, and say what you give up. The Java model on this page shows a DynamoDB-style table answering its designed query with one ordered range read and needing a second index for a query it was not designed for.')
    ],
    steps: ['List access patterns and their rates', 'Check consistency and transaction needs per operation', 'Estimate data size, write rate and regions', 'Default to PostgreSQL; justify anything else', 'Design keys so each query hits one partition in order', 'Plan secondary indexes or projections for the rest'],
    code: sqlCode['sql-nosql'],
    mistakes: [
      'Choosing NoSQL because "it scales" without access patterns or numbers.',
      'Modelling Cassandra or DynamoDB like normalised SQL tables and then needing joins.',
      'Partition keys with low cardinality that create hot partitions.',
      'Assuming every NoSQL store is eventually consistent, or that none support transactions.',
      'Moving a system of record with money or inventory to a store without the needed transactions.'
    ],
    failures: [
      'A team moved bookings to a document store for speed; double bookings appeared because the seat check spanned documents without a transaction.',
      'A DynamoDB table used status as the partition key; almost all items were PENDING and one partition throttled while capacity elsewhere sat idle.',
      'A Cassandra table keyed by user_id grew unbounded partitions for heavy users, and reads timed out until the key was bucketed by month.'
    ],
    tradeoffs: [
      ['PostgreSQL', 'Systems of record, ad-hoc queries, joins and multi-row transactions.', 'Write volume or global multi-region writes beyond a single primary with partitioning.', 'Partitioning plus read replicas, or Citus/Yugabyte-style distributed SQL.'],
      ['Cassandra', 'Massive write rates, time series, multi-datacentre availability.', 'Ad-hoc queries, joins, or frequent cross-row transactions.', 'PostgreSQL with partitioning, or a managed wide-column service.'],
      ['DynamoDB', 'Serverless key-based access with predictable patterns and AWS integration.', 'Unknown or analytical query patterns.', 'PostgreSQL on RDS, with DynamoDB only for the hot key-value path.']
    ],
    questions: [
      ['When would you choose SQL over NoSQL?', 'For systems of record that need constraints, joins, ad-hoc queries and multi-row transactions.', 'Payments, bookings and inventory need invariants enforced atomically across rows, which relational databases do well. They also let us add new queries later without redesigning storage. I choose NoSQL only when a concrete requirement such as write rate, global writes or data shape outgrows that.', 'Do not say SQL cannot scale; partitioning, replicas and distributed SQL exist.',
        ['What does PostgreSQL offer for semi-structured data?', 'jsonb columns with GIN indexes, so flexible attributes can live next to relational data.'],
        ['What is a polyglot persistence architecture?', 'Using several stores, each for what it does best, such as PostgreSQL plus Redis plus a search engine.']],
      ['What are the main NoSQL categories?', 'Key-value, document, wide-column and graph databases.', 'Key-value stores like Redis or DynamoDB find a value by key. Document stores like MongoDB keep JSON documents with indexes on fields, and wide-column stores like Cassandra partition rows by key and sort them inside the partition. Graph databases like Neo4j model relationships as first-class edges for traversals.', 'Do not lump them together as one technology with the same properties.',
        ['Which category fits chat history?', 'Wide-column: partition by conversation, cluster by message time, read the latest N in order.'],
        ['Which fits a product catalogue with varying attributes?', 'A document store, or PostgreSQL with jsonb for the variable attributes.']],
      ['How do you design a Cassandra or DynamoDB table?', 'Start from the queries, then choose partition and sort keys so each query reads one partition in order.', 'I list every access pattern with its rate, such as "latest orders of a customer". The partition key spreads load and groups what is read together, and the sort key orders it, such as customer_id plus created_at. Queries the key cannot serve get a separate table or a secondary index.', 'Do not start from an entity-relationship diagram and hope to query it later.',
        ['What is a hot partition?', 'One key receiving a large share of traffic, which throttles even if the cluster has spare capacity.'],
        ['How do you fix an unbounded partition?', 'Add a bucket to the key, such as customer_id plus month, so each partition stays bounded.']],
      ['What consistency options does Cassandra give?', 'A consistency level per request, such as ONE, QUORUM or ALL.', 'With replication factor 3, writing and reading at QUORUM means two of three replicas acknowledge each, so reads see the latest successful write. ONE is faster and more available but can return stale data. LOCAL_QUORUM keeps the quorum inside one datacentre to avoid cross-region latency.', 'Do not say Cassandra is only eventually consistent.',
        ['What is the R + W > N rule?', 'If read and write replica counts together exceed the replication factor, every read overlaps the latest write.'],
        ['What are lightweight transactions?', 'Compare-and-set writes such as INSERT ... IF NOT EXISTS, implemented with Paxos and much slower than normal writes.']],
      ['Does MongoDB support transactions?', 'Yes, multi-document ACID transactions since version 4.0 for replica sets and 4.2 for sharded clusters.', 'Single-document writes were always atomic, which is why embedding related data in one document is common. Multi-document transactions exist but add latency and have time and size limits, so MongoDB recommends modelling to avoid needing them. Write concern majority and read concern majority control durability and read freshness.', 'Do not claim MongoDB has no transactions.',
        ['When should data be embedded versus referenced?', 'Embed what is read and written together and bounded in size; reference what is shared or grows without limit.'],
        ['What is the 16 MB limit?', 'The maximum BSON document size, which rules out unbounded arrays inside one document.']],
      ['What consistency and transactions does DynamoDB provide?', 'Eventually consistent reads by default, strongly consistent reads on request, and ACID transactions over up to 100 items.', 'GetItem and Query can be strongly consistent on the base table and local secondary indexes, while global secondary indexes are always eventually consistent. TransactWriteItems and TransactGetItems give all-or-nothing operations across up to 100 items and tables in one region. Conditional writes provide optimistic locking with a version attribute.', 'Do not promise strong reads from a GSI.',
        ['How do you implement optimistic locking in DynamoDB?', 'Store a version attribute and write with a condition expression that the version is unchanged.'],
        ['What is single-table design?', 'Storing several entity types in one table with generic keys so related items can be fetched in one Query.']],
      ['What do you give up when moving from SQL to NoSQL?', 'Ad-hoc queries, joins, broad constraints and easy multi-row transactions, plus familiar tooling.', 'Every new query may need a new table or index, and denormalised copies must be kept in sync by the application. Analytics usually require exporting data to a warehouse. The team also needs new operational skills for backups, repairs and capacity planning.', 'Do not present NoSQL as free performance.',
        ['How do you keep denormalised copies in sync?', 'Write through events or change streams with idempotent consumers, and reconcile periodically.'],
        ['How do you run analytics on DynamoDB data?', 'Export to S3 and query with Athena, or stream changes to a warehouse.']],
      ['Scenario: design storage for a chat app with 50 million messages a day.', 'A wide-column store partitioned by conversation and time bucket, sorted by message time.', 'The hot paths are "append a message" and "read the latest messages of a conversation", which map to partition key (conversation_id, day bucket) and clustering by message id or time descending. Cassandra or DynamoDB handle the write volume and spread load, and buckets keep partitions bounded. User profiles and group membership can stay in PostgreSQL, where joins and constraints matter.', 'Do not put all messages in one relational table without partitioning and expect it to stay fast.',
        ['How do you get unread counts?', 'Keep a per-user, per-conversation read cursor and count messages after it, or maintain a counter.'],
        ['How do you search messages?', 'Stream them into a search engine; the primary store is designed for key access, not text search.']],
      ['Scenario: a product manager wants to move order management to MongoDB "because it is faster". How do you respond?', 'Ask which access pattern is slow, measure, and show what order management needs from the database.', 'Order management needs atomic updates across order, payment and inventory, plus reporting queries, which PostgreSQL already serves. I would profile the slow path, usually a missing index, an N+1 query or a fat transaction, and fix that first. If a real need for flexible documents remains, jsonb in PostgreSQL covers it without a migration.', 'Do not refuse without data, and do not migrate without data either.',
        ['What evidence would change your mind?', 'A measured write or availability requirement that PostgreSQL with partitioning and replicas cannot meet.'],
        ['What does the migration cost?', 'Dual writes or backfills, rewritten queries, new operations runbooks and a risky cutover.']],
      ['Scenario: a DynamoDB table throttles although total capacity looks fine. Diagnose it.', 'A hot partition key is concentrating traffic; check key distribution and redesign or shard the key.', 'CloudWatch metrics and contributor insights show which keys get most traffic, often a status, date or tenant with low cardinality. I spread writes by adding a suffix or a better key, and use a GSI or a separate table for the status query. For read-heavy hot items I add caching, such as DAX or Redis.', 'Do not just raise provisioned capacity; a single partition has its own throughput limit.',
        ['What does write sharding look like?', 'Append a random or computed suffix such as 0–9 to the key and query all suffixes in parallel when reading.'],
        ['Does on-demand mode remove the problem?', 'It adapts table capacity, but a single hot key can still be throttled.']]
    ],
    revision: [
      'Default to PostgreSQL for systems of record; justify NoSQL with access patterns and numbers.',
      'Document (MongoDB): embed what is read together. Wide-column (Cassandra): partition + clustering order.',
      'DynamoDB: partition key + sort key; strong reads on request (not on GSIs); transactions up to 100 items.',
      'Design NoSQL keys from queries; avoid hot and unbounded partitions.',
      'Consistency is a per-request knob (QUORUM, majority), not just "eventual".',
      'Polyglot is normal: PostgreSQL + Redis + search + event store.'
    ],
    docs: [
      source('Apache Cassandra docs · Data modeling', 'https://cassandra.apache.org/doc/latest/cassandra/developing/data-modeling/index.html'),
      source('MongoDB docs · Transactions', 'https://www.mongodb.com/docs/manual/core/transactions/'),
      source('Amazon DynamoDB · Read consistency', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html'),
      source('Amazon DynamoDB · Transactions', 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html'),
      pg('JSON types (jsonb)', 'datatype-json.html')
    ]
  })
};
