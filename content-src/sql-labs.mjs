// Source for the "Runnable SQL" cards on the SQL query-writing pages. content-src/gen-sql-labs.mjs runs every query
// on SQLite (node:sqlite) and writes topic-pages-sql-lab.js with the real result rows; checks/topic-pages-sql.test.mjs re-runs them.
// The SQL is portable: the same statements run unchanged on PostgreSQL 16+ and SQLite 3.39+.
export const company = `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL,
  dept_id INTEGER REFERENCES departments(id),   -- NULL: not assigned yet
  manager_id INTEGER REFERENCES employees(id),
  salary INTEGER NOT NULL
);
INSERT INTO departments VALUES (1, 'Engineering'), (2, 'Sales'), (3, 'HR'), (4, 'Legal');
INSERT INTO employees VALUES
  (1, 'Asha', 1, NULL, 250000), (2, 'Ravi', 1, 1, 180000), (3, 'Meera', 1, 1, 180000),
  (4, 'Kabir', 1, 2, 120000), (5, 'Neha', 2, NULL, 150000), (6, 'Arjun', 2, 5, 90000),
  (7, 'Priya', 2, 5, 160000), (8, 'Vikram', NULL, 1, 70000), (9, 'Sara', 3, NULL, 110000);`;

export const shop = `CREATE TABLE orders (id INTEGER PRIMARY KEY, customer TEXT NOT NULL, day INTEGER NOT NULL, amount INTEGER NOT NULL);
CREATE TABLE logins (user_id TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (user_id, day));
CREATE TABLE customers (id INTEGER PRIMARY KEY, email TEXT NOT NULL);
-- day = day of December 2026, kept as an integer so the same SQL runs on PostgreSQL and SQLite
INSERT INTO orders VALUES (1, 'anu', 1, 500), (2, 'anu', 3, 200), (3, 'bob', 3, 900), (4, 'anu', 4, 300),
  (5, 'bob', 6, 100), (6, 'cy', 6, 700), (7, 'anu', 8, 1000), (8, 'cy', 9, 50);
INSERT INTO logins VALUES ('anu', 1), ('anu', 2), ('anu', 3), ('anu', 5), ('anu', 6), ('bob', 2), ('bob', 4), ('bob', 5), ('bob', 6), ('bob', 7);
INSERT INTO customers VALUES (1, 'a@x.in'), (2, 'b@x.in'), (3, 'a@x.in'), (4, 'c@x.in'), (5, 'b@x.in'), (6, 'a@x.in');`;

export const labs = {
  'sql-joins': { setup: company, queries: [
    ['INNER JOIN: only employees that have a department', `SELECT e.name, d.name AS dept
FROM employees e
JOIN departments d ON d.id = e.dept_id
ORDER BY e.id;`],
    ['LEFT JOIN: keep every employee, NULL when there is no match', `SELECT e.name, d.name AS dept
FROM employees e
LEFT JOIN departments d ON d.id = e.dept_id
WHERE e.salary < 100000
ORDER BY e.id;`],
    ['Anti join: departments with no employees (NOT EXISTS)', `SELECT d.name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.id)
ORDER BY d.id;`],
    ['The NOT IN trap: one NULL dept_id makes the result empty', `SELECT d.name
FROM departments d
WHERE d.id NOT IN (SELECT e.dept_id FROM employees e);`],
    ['Self join: each employee with their manager', `SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id
WHERE e.dept_id = 1 OR e.dept_id IS NULL
ORDER BY e.id;`],
    ['FULL OUTER JOIN: unmatched rows from both sides', `SELECT e.name AS employee, d.name AS dept
FROM employees e
FULL OUTER JOIN departments d ON d.id = e.dept_id
WHERE e.id IS NULL OR d.id IS NULL
ORDER BY COALESCE(e.name, d.name);`]
  ] },
  'sql-aggregation': { setup: company, queries: [
    ['COUNT(*) versus COUNT(column)', `SELECT COUNT(*) AS all_rows, COUNT(dept_id) AS with_dept, COUNT(DISTINCT dept_id) AS depts
FROM employees;`],
    ['GROUP BY with an outer join keeps empty departments', `SELECT d.name, COUNT(e.id) AS headcount, COALESCE(SUM(e.salary), 0) AS payroll
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;`],
    ['WHERE filters rows, HAVING filters groups', `SELECT dept_id, COUNT(*) AS people, MAX(salary) AS top_salary
FROM employees
WHERE salary >= 95000
GROUP BY dept_id
HAVING COUNT(*) >= 2
ORDER BY dept_id;`],
    ['Conditional aggregation (pivot with CASE)', `SELECT d.name,
       SUM(CASE WHEN e.salary >= 150000 THEN 1 ELSE 0 END) AS senior_band,
       SUM(CASE WHEN e.salary < 150000 THEN 1 ELSE 0 END) AS other_band
FROM departments d
JOIN employees e ON e.dept_id = d.id
GROUP BY d.id, d.name
ORDER BY d.id;`]
  ] },
  'sql-subqueries': { setup: company, queries: [
    ['Scalar subquery: paid above the company average', `SELECT name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC, name;`],
    ['Correlated subquery: paid above their own department average', `SELECT e.name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id)
ORDER BY e.dept_id, e.name;`],
    ['The same question with a CTE and a join', `WITH dept_avg AS (
  SELECT dept_id, AVG(salary) AS avg_salary
  FROM employees
  WHERE dept_id IS NOT NULL
  GROUP BY dept_id
)
SELECT e.name, e.dept_id, e.salary
FROM employees e
JOIN dept_avg a ON a.dept_id = e.dept_id
WHERE e.salary > a.avg_salary
ORDER BY e.dept_id, e.name;`],
    ['Recursive CTE: Asha’s reporting chain with depth', `WITH RECURSIVE chain AS (
  SELECT id, name, 0 AS depth FROM employees WHERE id = 1
  UNION ALL
  SELECT e.id, e.name, c.depth + 1
  FROM employees e
  JOIN chain c ON e.manager_id = c.id
)
SELECT name, depth FROM chain ORDER BY depth, id;`]
  ] },
  'sql-window': { setup: company + '\n' + shop, queries: [
    ['ROW_NUMBER, RANK and DENSE_RANK on ties', `SELECT name, dept_id, salary,
       ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, id) AS rn,
       RANK()       OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS drnk
FROM employees
WHERE dept_id = 1
ORDER BY rn;`],
    ['LAG and LEAD: gap since the previous order per customer', `SELECT customer, day, amount,
       LAG(day) OVER (PARTITION BY customer ORDER BY day) AS prev_day,
       day - LAG(day) OVER (PARTITION BY customer ORDER BY day) AS gap,
       LEAD(amount) OVER (PARTITION BY customer ORDER BY day) AS next_amount
FROM orders
WHERE customer = 'anu'
ORDER BY day;`],
    ['Running total and share of the customer total', `SELECT customer, day, amount,
       SUM(amount) OVER (PARTITION BY customer ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running,
       SUM(amount) OVER (PARTITION BY customer) AS customer_total
FROM orders
ORDER BY customer, day;`],
    ['Moving sum over the last 3 orders (ROWS frame)', `SELECT id, day, amount,
       SUM(amount) OVER (ORDER BY day, id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS last3
FROM orders
ORDER BY day, id;`]
  ] },
  'sql-query-practice': { setup: company + '\n' + shop, queries: [
    ['Second highest distinct salary (DENSE_RANK)', `SELECT DISTINCT salary
FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r FROM employees) t
WHERE r = 2;`],
    ['Nth highest without window functions (N = 3, LIMIT/OFFSET)', `SELECT DISTINCT salary
FROM employees
ORDER BY salary DESC
LIMIT 1 OFFSET 2;`],
    ['Top 2 earners per department (ties broken by id)', `SELECT dept_id, name, salary
FROM (
  SELECT dept_id, name, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC, id) AS rn
  FROM employees
  WHERE dept_id IS NOT NULL
) t
WHERE rn <= 2
ORDER BY dept_id, rn;`],
    ['Duplicate emails and the rows a cleanup would delete', `SELECT email, COUNT(*) AS copies, MIN(id) AS keep_id
FROM customers
GROUP BY email
HAVING COUNT(*) > 1
ORDER BY email;`],
    ['Rows to delete: every duplicate except the lowest id', `SELECT id, email
FROM customers c
WHERE EXISTS (SELECT 1 FROM customers k WHERE k.email = c.email AND k.id < c.id)
ORDER BY id;`],
    ['Gaps and islands: login streaks per user', `SELECT user_id, MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*) AS streak
FROM (
  SELECT user_id, day, day - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY day) AS grp
  FROM logins
) t
GROUP BY user_id, grp
ORDER BY user_id, start_day;`],
    ['Each customer’s second order', `SELECT customer, day, amount
FROM (SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer ORDER BY day, id) AS rn FROM orders o) t
WHERE rn = 2
ORDER BY customer;`],
    ['Employees who earn more than their manager', `SELECT e.name, e.salary, m.name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON m.id = e.manager_id
WHERE e.salary > m.salary;`]
  ] }
};
