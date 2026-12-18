import "dotenv/config";
import { prisma } from "@/lib/prisma";

/**
 * Seeds the Class 11 CS "Lists" practical for Zeeshan and Rolex only.
 * Idempotent: rerunning updates the same assignment and replaces its question set.
 *
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/seed-list-practicals.ts
 */

const BATCH_ID = "cmue7ywjs000p5irwwdr5qzea"; // Class 11 / B Code Brain
const SUBJECT_ID = "cmue7ywgy00085irw76w1zbqx"; // Computer Science
const CLASS_ID = "cmue7ywg500015irw4sofszke"; // Class 11
const TOPIC = "Lists";
const TITLE = "Lists — Class 11 Computer Science Practical";
const SOURCE_TAG = "list-practical-v1";

// StudentProfile IDs (only these two can see it)
const ALLOWED_STUDENT_PROFILE_IDS = [
  "cmulgcn2d00033yo4ky854g9i", // Satya Narayan Sahu (rolex)
  "cmujclrer000m08lkjnaricy4", // Md Zeeshan Alam (zeeshanalam)
];

type Q = {
  stem: string;
  starter: string;
  tags: string[];
  difficulty?: "EASY" | "MEDIUM" | "HARD";
};

const QUESTIONS: Q[] = [
  // ── Set 1: Basics ───────────────────────────────────────────────────────
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q1.** What do you mean by *List* in Python?

Write your answer as a comment, then create one example list and print it.`,
    starter: `# Q1. What do you mean by List in Python?
# Answer (write in your own words):
# 

# Example list:
my_list = 
print(my_list)
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q2.** Write the output of the following code:

\`\`\`python
A = []
A
print(A)
\`\`\`

Run the code to check the output, then write the expected output as a comment.`,
    starter: `# Q2. Predict the output, then run to verify.
A = []
A
print(A)

# Output:
# 
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q3.** What do you mean by a *Nested list*? Give an example.

Write your answer as a comment and show a working nested list example.`,
    starter: `# Q3. What is a nested list?
# Answer:
# 

# Example of a nested list:
nested = 
print(nested)
# Access one inner element:
print(nested[0])
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q4.** Which method/syntax is used to create an empty list in Python?

Show at least two ways to create an empty list and print both.`,
    starter: `# Q4. Create an empty list in two ways.

# Way 1:

# Way 2:

print("Way 1:", )
print("Way 2:", )
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q5.** Negative indexing starts from the right side of the list. (True/False)

Print the answer and demonstrate with an example.`,
    starter: `# Q5. Negative indexing starts from the right side of the list (True/False)

answer = ""   # write True or False
print(answer)

# Demonstration:
L = [10, 20, 30, 40, 50]
print("L[-1] =", L[-1])
print("L[-2] =", L[-2])
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q6.** Write the code to convert the following string into a list.

String: \`"csiplearninghub"\``,
    starter: `# Q6. Convert the string into a list.
s = "csiplearninghub"

L = 
print(L)
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 1 · Q7.** Write a program to accept 10 numbers from the user and add even numbers in a list named \`evenlist\` and odd numbers in a list named \`oddlist\`.`,
    starter: `# Q7. Separate 10 numbers into evenlist and oddlist.
evenlist = []
oddlist = []

for i in range(10):
    n = int(input("Enter number: "))
    # add your condition here

print("Even list:", evenlist)
print("Odd list:", oddlist)
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 1 · Q8.** Write a function \`evensum(lst)\` in Python that takes a list of 10 numbers as argument and displays the sum of all even numbers in the list.`,
    starter: `# Q8. Sum of even numbers in a list.
def evensum(lst):
    total = 0
    # complete the function
    return total

# Test
numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
print("Sum of even numbers:", evensum(numbers))
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 1 · Q9.** What is the difference between *slicing* and *indexing* of a list?

Explain with a small Python example that shows both.`,
    starter: `# Q9. Difference between indexing and slicing.
# Answer:
# Indexing:
# Slicing:

L = [10, 20, 30, 40, 50]

# Indexing example:
print("Indexing L[2] =", )

# Slicing example:
print("Slicing L[1:4] =", )
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q10.** Write the output of the following code:

\`\`\`python
L = [[1, 2], [3, 4], [5, 6]]
print(L[0][0])
print(L[-1])
\`\`\``,
    starter: `# Q10. Predict the output, then run to verify.
L = [[1, 2], [3, 4], [5, 6]]
print(L[0][0])
print(L[-1])

# Output:
# line 1:
# line 2:
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 1 · Q11.** Write the output of the following code:

\`\`\`python
print([1, 3, 7, 9] < [3, 5, 4])
print(['A', 'b', 'c'] > ['z'])
\`\`\`

Run and explain why in a comment.`,
    starter: `# Q11. Compare lists and explain the result.
print([1, 3, 7, 9] < [3, 5, 4])
print(['A', 'b', 'c'] > ['z'])

# Explanation:
# 
`,
  },
  {
    tags: ["list-set-1", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 1 · Q12.** Write the output of the following code:

\`\`\`python
S = "csiplearninghub"
L = list(S)
print(L[-1:-5])
print(L[::-1])
print(L[1:8:2])
print(L[2:5])
\`\`\``,
    starter: `# Q12. Predict each output, then run to verify.
S = "csiplearninghub"
L = list(S)
print(L[-1:-5])
print(L[::-1])
print(L[1:8:2])
print(L[2:5])

# Expected outputs:
# 1.
# 2.
# 3.
# 4.
`,
  },
  // ── Set 2: Traversing & functions ───────────────────────────────────────
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q1.** What do you mean by *traversing* of a list in Python?

Explain with a small code example.`,
    starter: `# Q1. What is traversing of a list?
# Answer:
# 

L = ["Python", "List", "Traversal"]
# Traverse and print each element:
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q2.** Write the output of the following code:

\`\`\`python
A = [1, 2, 3, 4, 5]
print(A[2:6])
\`\`\``,
    starter: `# Q2. Predict the output, then run.
A = [1, 2, 3, 4, 5]
print(A[2:6])

# Output:
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q3.** Elements of a list are enclosed in ________ brackets.

Print the correct answer and show one example.`,
    starter: `# Q3. Elements of a list are enclosed in ________ brackets.
print("Answer:")

# Example:

`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q4.** Write an example of a nested list.`,
    starter: `# Q4. Example of a nested list.
nested_list = 
print(nested_list)
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q5.** Write the output of the following (if input string is \`INDIA\`):

\`\`\`python
A = list(input("Enter the String"))
print(A)
\`\`\``,
    starter: `# Q5. If the input is INDIA, what is the output?
# You can test by typing INDIA when prompted.
A = list(input("Enter the String: "))
print(A)

# Expected output when input is INDIA:
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 2 · Q6.** Which method is used to remove the last element of a list?

Show it with code.`,
    starter: `# Q6. Remove the last element of a list.
L = [10, 20, 30, 40]
print("Before:", L)

# remove last element

print("After:", L)
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q7.** Write a program to add only multiples of 3 from the given list.

\`\`\`python
A = [12, 3, 4, 56, 7, 9, 49, 34, 6]
\`\`\``,
    starter: `# Q7. Add only multiples of 3 from the given list.
A = [12, 3, 4, 56, 7, 9, 49, 34, 6]
total = 0

for n in A:
    # check multiple of 3
    pass

print("Sum of multiples of 3:", total)
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q8.** Write a function \`Lavg(lst)\` in Python that takes a list as argument and displays the average of all numbers in the list.`,
    starter: `# Q8. Average of numbers in a list.
def Lavg(lst):
    # calculate and display average
    pass

# Test
L = [10, 20, 30, 40, 50]
Lavg(L)
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q9.** Write a function \`double(lst)\` which takes a list as argument and multiplies each and every element of the list by 2.`,
    starter: `# Q9. Multiply each element of the list by 2.
def double(lst):
    # return/update list with doubled values
    pass

# Test
L = [1, 2, 3, 4, 5]
print("Original:", L)
print("Doubled:", double(L))
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q10.** Write the output of the following code:

\`\`\`python
A = list("Python List Questions")
for i in range(len(A)-1, 0, -5):
    print(A[i])
\`\`\``,
    starter: `# Q10. Predict the output, then run.
A = list("Python List Questions")
for i in range(len(A)-1, 0, -5):
    print(A[i])

# Output (one value per line):
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q11.** Write the output of the following code:

\`\`\`python
a = ['a', 'b', 'c']
b = a
a[0] = 'A'
print(a)
print(b)
\`\`\`

Also explain why \`b\` changed.`,
    starter: `# Q11. Predict output and explain.
a = ['a', 'b', 'c']
b = a
a[0] = 'A'
print(a)
print(b)

# Why did b change?
# Answer:
`,
  },
  {
    tags: ["list-set-2", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 2 · Q12.** Write the output of the following code:

\`\`\`python
k = "Subscribe to my blog"
L = list(k)
print(L[-1:-7:-3])
print(L[:15:-1])
print(L[1:len(k):5])
print(L[2:-15])
\`\`\``,
    starter: `# Q12. Predict each output, then run.
k = "Subscribe to my blog"
L = list(k)
print(L[-1:-7:-3])
print(L[:15:-1])
print(L[1:len(k):5])
print(L[2:-15])

# Expected outputs:
# 1.
# 2.
# 3.
# 4.
`,
  },
  // ── Set 3: Methods & operations ─────────────────────────────────────────
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 3 · Q1.** Differentiate between \`append()\` and \`extend()\` in Python lists with an example showing how each modifies the original list.`,
    starter: `# Q1. Difference between append() and extend()
# Answer:
# append():
# extend():

# Example:
a = [1, 2, 3]
b = [1, 2, 3]

a.append([4, 5])
b.extend([4, 5])

print("After append:", a)
print("After extend:", b)
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 3 · Q2.** Write the output of the following code:

\`\`\`python
nums = [10, 20, 30, 40, 50]
nums[1:4] = [99]
print(nums)
print(len(nums))
\`\`\``,
    starter: `# Q2. Predict the output, then run.
nums = [10, 20, 30, 40, 50]
nums[1:4] = [99]
print(nums)
print(len(nums))

# Output:
# line 1:
# line 2:
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 3 · Q3.** What is the difference between \`del L[i]\`, \`L.pop(i)\`, and \`L.remove(x)\`?

Mention which ones return a value and when each raises an error.`,
    starter: `# Q3. Difference between del L[i], L.pop(i), and L.remove(x)
# Answer:
# del L[i]:
# L.pop(i):
# L.remove(x):

# Demonstration:
L = [10, 20, 30, 40]
print("start:", L)

# del example

# pop example

# remove example
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 3 · Q4.** Write the output of the following code:

\`\`\`python
a = [1, 2, 3]
b = a.copy()
c = [a] * 2
b.append(4)
c[0].append(5)
print("a =", a)
print("b =", b)
print("c =", c)
\`\`\`

Explain why \`a\` and \`c\` are affected.`,
    starter: `# Q4. Predict output and explain.
a = [1, 2, 3]
b = a.copy()
c = [a] * 2
b.append(4)
c[0].append(5)
print("a =", a)
print("b =", b)
print("c =", c)

# Explanation:
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 3 · Q5.** Write a Python program to rotate a list to the right by \`k\` positions (handle \`k\` greater than \`len(L)\`) without using external libraries.`,
    starter: `# Q5. Rotate a list to the right by k positions.
def rotate_right(L, k):
    if len(L) == 0:
        return L
    k = k % len(L)   # handles k > len(L)
    # complete the rotation
    return L

# Test
nums = [1, 2, 3, 4, 5]
print(rotate_right(nums, 2))   # expected [4, 5, 1, 2, 3]
print(rotate_right(nums, 7))   # k > len(L)
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 3 · Q6.** Predict the output and explain why:

\`\`\`python
L = [5, 2, 9, 1, 5, 6]
print(L.sort())
print(L)
print(sorted(L, reverse=True))
\`\`\``,
    starter: `# Q6. Predict output and explain.
L = [5, 2, 9, 1, 5, 6]
print(L.sort())
print(L)
print(sorted(L, reverse=True))

# Explanation:
# L.sort() returns:
# sorted(...) returns:
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 3 · Q7.** Write a Python function \`remove_duplicates(L)\` that returns a new list containing only the unique elements of \`L\` while preserving their first-occurrence order.`,
    starter: `# Q7. Remove duplicates while preserving order.
def remove_duplicates(L):
    result = []
    # add each element only once
    return result

# Test
print(remove_duplicates([1, 2, 2, 3, 1, 4, 3, 5]))
# expected [1, 2, 3, 4, 5]
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 3 · Q8.** Write the output of the following code:

\`\`\`python
data = ['p', 'y', 't', 'h', 'o', 'n']
print(data[4:1:-1])
print(data[-2:-6:-2])
print(data[10:2:-1])
\`\`\``,
    starter: `# Q8. Predict each output, then run.
data = ['p', 'y', 't', 'h', 'o', 'n']
print(data[4:1:-1])
print(data[-2:-6:-2])
print(data[10:2:-1])

# Expected outputs:
# 1.
# 2.
# 3.
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 3 · Q9.** Write a Python program to find the second-largest distinct element in a list of integers. If fewer than two distinct elements exist, display an appropriate message.`,
    starter: `# Q9. Find the second-largest distinct element.
def second_largest(nums):
    # your code here
    pass

# Tests
print(second_largest([10, 20, 4, 45, 99, 99]))
print(second_largest([5, 5, 5]))
`,
  },
  {
    tags: ["list-set-3", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 3 · Q10.** Write a Python program to merge two sorted lists into a single sorted list without using \`sort()\` or \`sorted()\`.`,
    starter: `# Q10. Merge two sorted lists without sort()/sorted().
def merge_sorted(a, b):
    i = j = 0
    result = []
    # merge while both lists have elements

    # add remaining elements
    return result

# Test
print(merge_sorted([1, 3, 5, 7], [2, 4, 6, 8, 9]))
# expected [1, 2, 3, 4, 5, 6, 7, 8, 9]
`,
  },
  // ── Set 4: Practice programs ────────────────────────────────────────────
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 4 · Q1.** Write a Python program to count how many times a given element appears in a list without using the \`count()\` method.`,
    starter: `# Q4-1. Count occurrences without count().
def count_occurrences(L, target):
    count = 0
    # complete
    return count

# Test
nums = [1, 2, 3, 2, 4, 2, 5]
print(count_occurrences(nums, 2))  # expected 3
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 4 · Q2.** What is the output of the following code?

\`\`\`python
L = [1, 2, 3]
L.append([4, 5])
print(len(L))
print(L)
\`\`\``,
    starter: `# Q4-2. Predict the output, then run.
L = [1, 2, 3]
L.append([4, 5])
print(len(L))
print(L)

# Output:
# line 1:
# line 2:
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 4 · Q3.** Write a Python program to swap the first and last elements of a list in place.`,
    starter: `# Q4-3. Swap first and last elements in place.
def swap_ends(L):
    if len(L) < 2:
        return L
    # swap here
    return L

# Test
nums = [10, 20, 30, 40, 50]
print(swap_ends(nums))  # expected [50, 20, 30, 40, 10]
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 4 · Q4.** Predict the output of the following code:

\`\`\`python
a = [10, 20, 30]
b = a + [40]
a.extend([50])
print(a)
print(b)
\`\`\``,
    starter: `# Q4-4. Predict output, then run.
a = [10, 20, 30]
b = a + [40]
a.extend([50])
print(a)
print(b)

# Output:
# line 1:
# line 2:
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 4 · Q5.** Write a Python function \`find_min_max(L)\` that returns both the smallest and largest elements of a list without using \`min()\` or \`max()\`.`,
    starter: `# Q4-5. Find min and max without min()/max().
def find_min_max(L):
    if len(L) == 0:
        return None, None
    smallest = L[0]
    largest = L[0]
    # scan the list
    return smallest, largest

# Test
print(find_min_max([4, 7, 1, 9, 2, 8]))
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 4 · Q6.** What is the output of the following code?

\`\`\`python
nums = [2, 4, 6, 8, 10]
print(nums[::2])
print(nums[1::2])
print(nums[::-2])
\`\`\``,
    starter: `# Q4-6. Predict the output, then run.
nums = [2, 4, 6, 8, 10]
print(nums[::2])
print(nums[1::2])
print(nums[::-2])

# Output:
# line 1:
# line 2:
# line 3:
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 4 · Q7.** Write a Python program to remove all occurrences of a given value \`x\` from a list \`L\`.`,
    starter: `# Q4-7. Remove all occurrences of x from L.
def remove_all(L, x):
    result = []
    # keep elements that are not x
    return result

# Test
print(remove_all([1, 2, 3, 2, 4, 2, 5], 2))
# expected [1, 3, 4, 5]
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 4 · Q8.** Write a Python program to check whether a list is a palindrome (reads the same forward and backward).`,
    starter: `# Q4-8. Check whether a list is a palindrome.
def is_palindrome(L):
    # compare list with its reverse
    return False

# Tests
print(is_palindrome([1, 2, 3, 2, 1]))
print(is_palindrome([1, 2, 3, 4]))
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 4 · Q9.** Predict the output of the following code:

\`\`\`python
matrix = [[0] * 3] * 3
matrix[1][1] = 7
print(matrix)
\`\`\`

Explain why this happens.`,
    starter: `# Q4-9. Predict output and explain.
matrix = [[0] * 3] * 3
matrix[1][1] = 7
print(matrix)

# Explanation:
# 
`,
  },
  {
    tags: ["list-set-4", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 4 · Q10.** Write a Python program to split a list of integers into two lists: one containing positive numbers and the other containing negative numbers (ignore zeros).`,
    starter: `# Q4-10. Split into positive and negative lists.
def split_pos_neg(L):
    positives = []
    negatives = []
    # complete
    return positives, negatives

# Test
nums = [-5, 3, 0, -2, 8, -1, 7]
pos, neg = split_pos_neg(nums)
print("Positive:", pos)
print("Negative:", neg)
`,
  },
  // ── Set 5: More programs ────────────────────────────────────────────────
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q1.** Write a Python program to find the intersection (common elements) of two lists without duplicates.`,
    starter: `# Q5-1. Intersection of two lists without duplicates.
def intersection(a, b):
    result = []
    # add elements that are in both lists, only once
    return result

# Test
print(intersection([1, 2, 3, 4, 2], [2, 4, 6, 2]))
# expected [2, 4] (order may vary, but no duplicates)
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 5 · Q2.** Predict the output of the following code:

\`\`\`python
L = [10, 20, 30, 40]
L.insert(1, 15)
L.insert(-1, 35)
print(L)
\`\`\``,
    starter: `# Q5-2. Predict the output, then run.
L = [10, 20, 30, 40]
L.insert(1, 15)
L.insert(-1, 35)
print(L)

# Output:
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q3.** Write a Python program to remove all even numbers from a list in place.`,
    starter: `# Q5-3. Remove all even numbers from a list in place.
def remove_evens(L):
    # be careful when removing while iterating
    i = 0
    while i < len(L):
        # complete
        pass
    return L

# Test
nums = [1, 2, 3, 4, 5, 6, 7, 8]
print(remove_evens(nums))  # expected [1, 3, 5, 7]
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "EASY",
    stem: `**Set 5 · Q4.** Write the output of the following code:

\`\`\`python
nums = [1, 2, 3]
nums *= 3
print(nums)
print(nums.count(2))
\`\`\``,
    starter: `# Q5-4. Predict the output, then run.
nums = [1, 2, 3]
nums *= 3
print(nums)
print(nums.count(2))

# Output:
# line 1:
# line 2:
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 5 · Q5.** Write a Python function \`chunk_list(L, size)\` that splits a list into sublists of length \`size\` (the last sublist may be shorter).`,
    starter: `# Q5-5. Split a list into chunks.
def chunk_list(L, size):
    result = []
    # build chunks of given size
    return result

# Tests
print(chunk_list([1, 2, 3, 4, 5, 6, 7], 3))
# expected [[1, 2, 3], [4, 5, 6], [7]]
print(chunk_list(['a', 'b', 'c', 'd'], 2))
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q6.** Predict the output and explain any error/behavior:

\`\`\`python
L = ['a', 'b', 'c', 'd']
print(L.pop(1))
print(L.remove('d'))
print(L)
\`\`\``,
    starter: `# Q5-6. Predict output and explain.
L = ['a', 'b', 'c', 'd']
print(L.pop(1))
print(L.remove('d'))
print(L)

# Explanation:
# L.pop(1) returns:
# L.remove('d') returns:
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q7.** Write a Python program to find the index of all occurrences of a target element in a list.`,
    starter: `# Q5-7. Find indices of all occurrences of target.
def find_all_indices(L, target):
    indices = []
    # collect every index where L[index] == target
    return indices

# Test
print(find_all_indices([10, 20, 30, 20, 40, 20], 20))
# expected [1, 3, 5]
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q8.** Write the output of the following code:

\`\`\`python
A = [1, 2, 3, 4, 5, 6]
A[1:5:2] = [20, 40]
print(A)
\`\`\``,
    starter: `# Q5-8. Predict the output, then run.
A = [1, 2, 3, 4, 5, 6]
A[1:5:2] = [20, 40]
print(A)

# Output:
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "MEDIUM",
    stem: `**Set 5 · Q9.** Write a Python program to flatten a 2D list (list of lists) into a single 1D list using loops.`,
    starter: `# Q5-9. Flatten a 2D list into 1D.
def flatten(matrix):
    flat = []
    # loop through rows and elements
    return flat

# Test
print(flatten([[1, 2], [3, 4], [5, 6]]))
# expected [1, 2, 3, 4, 5, 6]
`,
  },
  {
    tags: ["list-set-5", SOURCE_TAG],
    difficulty: "HARD",
    stem: `**Set 5 · Q10.** Write a Python program to check if list \`B\` is a sublist (contiguous slice) of list \`A\`.`,
    starter: `# Q5-10. Check if B is a contiguous sublist of A.
def is_sublist(A, B):
    if len(B) == 0:
        return True
    # check every possible starting position
    return False

# Tests
print(is_sublist([1, 2, 3, 4, 5], [2, 3, 4]))  # True
print(is_sublist([1, 2, 3, 4, 5], [2, 4]))     # False
`,
  },
];

async function main() {
  const batch = await prisma.batch.findUnique({
    where: { id: BATCH_ID },
    select: { id: true, name: true, classRoom: { select: { name: true } } },
  });
  if (!batch) throw new Error(`Batch not found: ${BATCH_ID}`);
  console.log(`Batch: ${batch.classRoom.name} / ${batch.name}`);

  const chapter = await prisma.subjectPricingItem.findUnique({
    where: { batchId_subjectId_name: { batchId: BATCH_ID, subjectId: SUBJECT_ID, name: TOPIC } },
    select: { id: true, name: true },
  });
  if (!chapter) throw new Error(`Chapter '${TOPIC}' not found for this batch/subject`);
  console.log(`Chapter: ${chapter.name}`);

  // Upsert the assignment.
  const existing = await prisma.practicalAssignment.findUnique({
    where: { batchId_subjectId_topic: { batchId: BATCH_ID, subjectId: SUBJECT_ID, topic: TOPIC } },
    select: { id: true },
  });

  const assignment =
    existing ??
    (await prisma.practicalAssignment.create({
      data: {
        batchId: BATCH_ID,
        subjectId: SUBJECT_ID,
        topic: TOPIC,
        title: TITLE,
        instructions:
          "Class 11 Computer Science — List chapter practical. Read each question carefully, write your Python solution in the editor, run it in the terminal, and mark it done when you are satisfied. Output-prediction questions: run the code and also write the expected output as comments.",
        status: "DRAFT",
        restrictedStudentIds: ALLOWED_STUDENT_PROFILE_IDS,
      },
      select: { id: true },
    }));

  await prisma.practicalAssignment.update({
    where: { id: assignment.id },
    data: {
      title: TITLE,
      instructions:
        "Class 11 Computer Science — List chapter practical. Read each question carefully, write your Python solution in the editor, run it in the terminal, and mark it done when you are satisfied. Output-prediction questions: run the code and also write the expected output as comments.",
      status: "DRAFT", // keep draft until questions are attached
      restrictedStudentIds: ALLOWED_STUDENT_PROFILE_IDS,
    },
  });
  console.log(`Assignment: ${assignment.id}`);

  // Remove previous links/questions from this source for a clean rerun.
  const oldLinks = await prisma.practicalAssignmentQuestion.findMany({
    where: { assignmentId: assignment.id },
    select: { id: true, questionId: true },
  });
  if (oldLinks.length > 0) {
    await prisma.practicalAssignmentQuestion.deleteMany({ where: { assignmentId: assignment.id } });
    // Delete only questions that carry our source tag and are not used by other assignments.
    for (const link of oldLinks) {
      const otherUse = await prisma.practicalAssignmentQuestion.count({
        where: { questionId: link.questionId, NOT: { assignmentId: assignment.id } },
      });
      const q = await prisma.question.findUnique({ where: { id: link.questionId }, select: { tags: true } });
      const tags = (q?.tags as string[] | null) ?? [];
      if (otherUse === 0 && tags.includes(SOURCE_TAG)) {
        await prisma.practicalAttempt.deleteMany({ where: { questionId: link.questionId, assignmentId: assignment.id } });
        await prisma.question.delete({ where: { id: link.questionId } }).catch(() => {});
      }
    }
    console.log(`Cleared ${oldLinks.length} old linked questions.`);
  }

  // Create questions and attach in order.
  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i]!;
    const question = await prisma.question.create({
      data: {
        type: "CODING",
        classRoomId: CLASS_ID,
        subjectId: SUBJECT_ID,
        difficulty: q.difficulty ?? "MEDIUM",
        topic: TOPIC,
        isPractical: true,
        tags: q.tags,
        stem: q.stem,
        allowedLanguages: ["python"],
        starterCode: { python: q.starter },
      },
      select: { id: true },
    });
    await prisma.practicalAssignmentQuestion.create({
      data: { assignmentId: assignment.id, questionId: question.id, order: i + 1 },
    });
  }
  console.log(`Created ${QUESTIONS.length} questions.`);

  // Publish (safe now that questions exist).
  await prisma.practicalAssignment.update({
    where: { id: assignment.id },
    data: { status: "PUBLISHED" },
  });

  const final = await prisma.practicalAssignment.findUnique({
    where: { id: assignment.id },
    select: {
      id: true,
      title: true,
      status: true,
      topic: true,
      restrictedStudentIds: true,
      _count: { select: { questions: true } },
    },
  });
  console.log("DONE:", JSON.stringify(final, null, 2));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
