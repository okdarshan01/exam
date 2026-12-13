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
