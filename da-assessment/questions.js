// MCQ: [question, options, correct index]. 5 easy, 2 moderate.
const MCQ = [
  ["What is the primary purpose of data analysis?", ["To increase the size of a dataset", "To extract meaningful insights from data", "To develop website interfaces", "To remove all numerical values"], 1],
  ["Which Python library is mainly used for working with tabular data?", ["Matplotlib", "TensorFlow", "Pandas", "Flask"], 2],
  ["What is the mean of the following values: 10, 20, 30, 40, 50?", ["30", "25", "35", "40"], 0],
  ["Which of the following is an example of categorical data?", ["Student age", "Monthly salary", "Student height", "Blood group"], 3],
  ["Which chart is most suitable for showing changes in temperature over seven consecutive days?", ["Pie chart", "Line chart", "Histogram", "Box plot"], 1],
  ["A dataset contains the values [10, 12, 14, 16, 100]. Which measure is most suitable for representing the typical value without being heavily affected by the extreme value?", ["Mean", "Maximum", "Median", "Range"], 2],
  ["Two variables have a correlation coefficient of -0.85. What does this indicate?", ["A strong negative linear relationship", "A strong positive linear relationship", "No linear relationship", "Both variables have identical values"], 0]
];
// CODE: [question, editable starter code].
const CODE = [
  ["Write a Python program to calculate and print the average marks, highest marks and lowest marks from the given list.", `marks = [65, 78, 92, 55, 84, 73]

# Calculate average marks

# Find highest marks

# Find lowest marks

# Print the results`],
  ["Using NumPy, write code to find and print all the values greater than 50 from the given array. Also print the total number of such values.", `import numpy as np

data = np.array([25, 60, 45, 80, 35, 95, 55])

# Filter values greater than 50

# Count the filtered values

# Print the results`],
  ["Using Pandas, create a DataFrame from the given dictionary. Replace missing marks with the mean of the available marks, and display the updated DataFrame.", `import pandas as pd

data = {
    "Name": ["Amit", "Priya", "Rahul", "Neha", "Ravi"],
    "Marks": [75, None, 85, 90, None]
}

# Create a DataFrame

# Calculate mean marks

# Replace missing values

# Display the updated DataFrame`]
];

// ==========================================
// EXTRA QUESTIONS: Q11 TO Q20
// ==========================================

const EXTRA = [

    // Q11 - Easy MCQ
    {
        type: "mcq",
        question: "What is the purpose of data cleaning?",
        options: [
            "To increase the number of columns",
            "To remove or correct inaccurate and inconsistent data",
            "To convert every value into text",
            "To delete the entire dataset"
        ],
        correct: 1
    },

    // Q12 - Easy MCQ
    {
        type: "mcq",
        question: "Which chart is most suitable for showing the distribution of students' marks?",
        options: [
            "Pie chart",
            "Line chart",
            "Histogram",
            "Flowchart"
        ],
        correct: 2
    },

    // Q13 - Easy MCQ
    {
        type: "mcq",
        question: "Which Pandas function is used to display the number of rows and columns in a DataFrame?",
        options: [
            "df.shape",
            "df.head()",
            "df.mean()",
            "df.tail()"
        ],
        correct: 0
    },

    // Q14 - Case Study Based MCQ
    {
        type: "mcq",

        question: `An e-commerce company reports a 20% decrease in monthly sales. You have access to customer details, product information, order history and pricing data.

As a Data Analyst, which approach would be most appropriate to identify the reason for the decline?`,

        options: [
            "Compare total sales and recommend increasing product prices",

            "Clean the data, compare monthly sales trends, analyze product and customer segments, and present findings using visualizations",

            "Analyze only the best-selling products and remove low-performing products from the dataset",

            "Calculate average monthly sales and recommend increasing the advertising budget"
        ],

        correct: 1
    },

    // Q15 - Output Prediction
    {
        type: "mcq",
        question: "What will be the output of the following Python code?",
        snippet: `data = [10, 20, 30, 40, 50]

print(len(data))
print(data[2])`,
        options: [
            "5 and 20",
            "4 and 30",
            "5 and 30",
            "5 and 40"
        ],
        correct: 2
    },

    // Q16 - Output Prediction
    {
        type: "mcq",
        question: "What will be the output of the following NumPy code?",
        snippet: `import numpy as np

arr = np.array([2, 4, 6, 8])

print(np.sum(arr))
print(np.mean(arr))`,
        options: [
            "20 and 5.0",
            "20 and 4.0",
            "10 and 5.0",
            "24 and 6.0"
        ],
        correct: 0
    },

    // Q17 - Hard Analytical Question
    {
        type: "mcq",
        question: `An online store has the following sales information:

Category A: 10 orders with an average order value of Rs. 200.
Category B: 30 orders with an average order value of Rs. 100.

What is the overall average order value across both categories?`,
        options: [
            "Rs. 150",
            "Rs. 175",
            "Rs. 100",
            "Rs. 125"
        ],
        correct: 3
    },

    // Q18 - Hard Analytical Question
    {
        type: "mcq",
        question: `You are preparing a dataset for a machine learning model. Some numerical values are missing.

You plan to replace the missing values using the mean.

Which approach correctly prevents data leakage?`,
        options: [
            "Calculate the mean using the entire dataset before splitting",
            "Split the dataset, calculate the mean using training data only, and apply it to both datasets",
            "Calculate the mean using testing data only",
            "Calculate a separate mean from the testing data for test preprocessing"
        ],
        correct: 1
    },

    // Q19 - Arrange Steps
    {
        type: "order",
        question: "Arrange the following data analysis steps in the correct order using the Up and Down buttons.",

        steps: [
            "Present findings and recommendations",
            "Clean missing and incorrect data",
            "Collect and load the dataset",
            "Create charts from the calculated results",
            "Calculate statistics and analyze the cleaned data"
        ],

        correct: [2, 1, 4, 3, 0]
    },

    // Q20 - Match the Columns
    {
        type: "match",
        question: "Match each Pandas operation in Column A with its correct purpose in Column B.",

        left: [
            "df.drop_duplicates()",
            "df.isna().sum()",
            'df.groupby("Department")["Salary"].mean()',
            'df.sort_values("Marks", ascending=False)'
        ],

        right: [
            "Calculate average salary for each department",
            "Arrange marks from highest to lowest",
            "Remove duplicate rows",
            "Count missing values in each column"
        ],

        correct: [2, 3, 0, 1]
    }

];


// ==========================================
// COMBINE ALL QUESTIONS WITHOUT CHANGING
// THE ORIGINAL QUESTION NUMBERS
// ==========================================

const QUESTIONS = [

    ...MCQ.map(q => ({
        type: "mcq",
        question: q[0],
        options: q[1],
        correct: q[2]
    })),

    ...CODE.map(q => ({
        type: "code",
        question: q[0],
        starter: q[1]
    })),

    ...EXTRA

];
