
const API_URL = "http://localhost:8080/api/transactions";

let editingId = null;
let allTransactions = [];
let incomeExpenseChart = null;
let categoryChart = null;

// HTML elements
const form = document.getElementById("transactionForm");

const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const descriptionInput = document.getElementById("description");

const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");

const transactionList = document.getElementById("transactionList");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");

const reportMonth = document.getElementById("reportMonth");
const exportButton = document.getElementById("exportButton");
const formMessage = document.getElementById("formMessage");

// Local date helpers
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
    return getToday().slice(0, 7);
}

// Initial field values
dateInput.value = getToday();
reportMonth.value = getCurrentMonth();

// Currency formatting
function formatCurrency(amount) {
    return Number(amount || 0).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    });
}

// Show a message in the form
function showFormMessage(message, success = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle("success-message", success);
}

// Load all transactions from backend
async function loadTransactions() {
    transactionList.innerHTML =
        '<p class="empty-message">Loading transactions...</p>';

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load transactions.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected response from backend.");
        }

        allTransactions = data;

        updateSummary();
        displayTransactions();
        updateCharts();
        updateMonthlyReport();

    } catch (error) {
        console.error("Load error:", error);

        transactionList.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "Cannot connect to backend. Make sure Spring Boot is running.";

        transactionList.appendChild(message);
    }
}

// Update dashboard summary
function updateSummary() {
    let totalIncome = 0;
    let totalExpense = 0;

    allTransactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "INCOME") {
            totalIncome += amount;
        } else if (transaction.type === "EXPENSE") {
            totalExpense += amount;
        }
    });

    document.getElementById("income").textContent =
        formatCurrency(totalIncome);

    document.getElementById("expense").textContent =
        formatCurrency(totalExpense);

    document.getElementById("balance").textContent =
        formatCurrency(totalIncome - totalExpense);
}

// Display transaction history
function displayTransactions() {
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedType = filterType.value;

    const filteredTransactions = allTransactions.filter(transaction => {
        const title = (transaction.title || "").toLowerCase();
        const category = (transaction.category || "").toLowerCase();
        const description = (transaction.description || "").toLowerCase();

        const matchesSearch =
            title.includes(searchText) ||
            category.includes(searchText) ||
            description.includes(searchText);

        const matchesType =
            selectedType === "ALL" ||
            transaction.type === selectedType;

        return matchesSearch && matchesType;
    });

    transactionList.innerHTML = "";

    if (filteredTransactions.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No transactions found.";

        transactionList.appendChild(message);
        return;
    }

    // Newest date first
    const sortedTransactions = [...filteredTransactions].sort((a, b) => {
        return (b.date || "").localeCompare(a.date || "");
    });

    sortedTransactions.forEach(transaction => {
        const item = document.createElement("div");
        item.className = "transaction-item";

        // Transaction information
        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h3");
        title.textContent = transaction.title || "Untitled";

        const category = document.createElement("p");
        category.textContent =
            `${transaction.category || "No category"} • ${transaction.date || ""}`;

        const description = document.createElement("p");
        description.textContent = transaction.description || "";

        info.append(title, category, description);

        // Amount and action buttons
        const right = document.createElement("div");
        right.className = "transaction-right";

        const amount = document.createElement("span");
        amount.className = "transaction-amount";

        if (transaction.type === "INCOME") {
            amount.classList.add("amount-income");
            amount.textContent =
                "+ " + formatCurrency(transaction.amount);
        } else {
            amount.classList.add("amount-expense");
            amount.textContent =
                "- " + formatCurrency(transaction.amount);
        }

        const actions = document.createElement("div");
        actions.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        actions.append(editButton, deleteButton);
        right.append(amount, actions);

        item.append(info, right);
        transactionList.appendChild(item);
    });
}

// Add or update transaction
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    showFormMessage("");

    const transaction = {
        title: titleInput.value.trim(),
        amount: Number(amountInput.value),
        type: typeInput.value,
        category: categoryInput.value.trim(),
        date: dateInput.value,
        description: descriptionInput.value.trim()
    };

    // Frontend validation
    if (!transaction.title) {
        showFormMessage("Title is required.");
        titleInput.focus();
        return;
    }

    if (!Number.isFinite(transaction.amount) ||
        transaction.amount <= 0) {
        showFormMessage("Enter an amount greater than zero.");
        amountInput.focus();
        return;
    }

    if (!transaction.category) {
        showFormMessage("Category is required.");
        categoryInput.focus();
        return;
    }

    if (!transaction.date) {
        showFormMessage("Date is required.");
        dateInput.focus();
        return;
    }

    const url = editingId !== null
        ? `${API_URL}/${editingId}`
        : API_URL;

    const method = editingId !== null ? "PUT" : "POST";

    try {
        submitButton.disabled = true;

        submitButton.textContent =
            editingId !== null ? "Updating..." : "Adding...";

        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        const result = await response.json().catch(() => null);

        if (!response.ok) {
            if (result?.errors) {
                showFormMessage(
                    Object.values(result.errors).join(", ")
                );
            } else {
                showFormMessage(
                    result?.message || "Unable to save transaction."
                );
            }
            return;
        }

        const wasEditing = editingId !== null;

        resetForm();

        await loadTransactions();

        showFormMessage(
            wasEditing
                ? "Transaction updated successfully!"
                : "Transaction added successfully!",
            true
        );

    } catch (error) {
        console.error("Save error:", error);
        showFormMessage("Backend connection failed.");

    } finally {
        submitButton.disabled = false;

        if (editingId === null) {
            submitButton.textContent = "Add Transaction";
        } else {
            submitButton.textContent = "Update Transaction";
        }
    }
});

// Edit transaction
function editTransaction(id) {
    const transaction = allTransactions.find(item =>
        String(item.id) === String(id)
    );

    if (!transaction) {
        alert("Transaction not found.");
        return;
    }

    editingId = transaction.id;

    titleInput.value = transaction.title || "";
    amountInput.value = transaction.amount ?? "";
    typeInput.value = transaction.type || "EXPENSE";
    categoryInput.value = transaction.category || "";
    dateInput.value = transaction.date || getToday();
    descriptionInput.value = transaction.description || "";

    document.getElementById("formHeading").textContent =
        "Edit Transaction";

    submitButton.textContent = "Update Transaction";
    cancelButton.hidden = false;

    showFormMessage("");

    document.querySelector(".form-section").scrollIntoView({
        behavior: "smooth"
    });
}

// Delete transaction
async function deleteTransaction(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            const result = await response.json().catch(() => null);

            alert(result?.message || "Unable to delete transaction.");
            return;
        }

        if (String(editingId) === String(id)) {
            resetForm();
        }

        await loadTransactions();

    } catch (error) {
        console.error("Delete error:", error);
        alert("Backend connection failed.");
    }
}

// Reset form
function resetForm() {
    form.reset();

    editingId = null;

    dateInput.value = getToday();

    document.getElementById("formHeading").textContent =
        "Add Transaction";

    submitButton.textContent = "Add Transaction";
    cancelButton.hidden = true;

    showFormMessage("");
}

cancelButton.addEventListener("click", resetForm);

// Search and type filter
searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);

// Monthly report
function updateMonthlyReport() {
    const selectedMonth = reportMonth.value;

    const monthlyTransactions = allTransactions.filter(transaction => {
        return transaction.date &&
            transaction.date.slice(0, 7) === selectedMonth;
    });

    let monthlyIncome = 0;
    let monthlyExpense = 0;

    monthlyTransactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "INCOME") {
            monthlyIncome += amount;
        } else if (transaction.type === "EXPENSE") {
            monthlyExpense += amount;
        }
    });

    const monthlySavings = monthlyIncome - monthlyExpense;

    document.getElementById("monthlyIncome").textContent =
        formatCurrency(monthlyIncome);

    document.getElementById("monthlyExpense").textContent =
        formatCurrency(monthlyExpense);

    document.getElementById("monthlySavings").textContent =
        formatCurrency(monthlySavings);

    document.getElementById("reportCount").textContent =
        `${monthlyTransactions.length} transactions found`;
}

reportMonth.addEventListener("change", updateMonthlyReport);

// CSV export
function exportCSV() {
    const selectedMonth = reportMonth.value;

    if (!selectedMonth) {
        alert("Please select a month.");
        return;
    }

    const monthlyTransactions = allTransactions.filter(transaction => {
        return transaction.date &&
            transaction.date.slice(0, 7) === selectedMonth;
    });

    if (monthlyTransactions.length === 0) {
        alert("No transactions available for this month.");
        return;
    }

    const headers = [
        "ID",
        "Title",
        "Amount",
        "Type",
        "Category",
        "Description",
        "Date"
    ];

    const rows = monthlyTransactions.map(transaction => [
        transaction.id,
        transaction.title,
        transaction.amount,
        transaction.type,
        transaction.category,
        transaction.description,
        transaction.date
    ]);

    function escapeCSV(value) {
        let text = String(value ?? "");

        // Protect spreadsheet formula cells
        if (/^[=+\-@\t\r]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `Expense_Report_${selectedMonth}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    // Release the temporary download URL
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

exportButton.addEventListener("click", exportCSV);

// Charts
function updateCharts() {
    let totalIncome = 0;
    let totalExpense = 0;

    const categoryTotals = {};

    allTransactions.forEach(transaction => {
        const amount = Number(transaction.amount) || 0;

        if (transaction.type === "INCOME") {
            totalIncome += amount;
        }

        if (transaction.type === "EXPENSE") {
            totalExpense += amount;

            const category = transaction.category || "Other";

            categoryTotals[category] =
                (categoryTotals[category] || 0) + amount;
        }
    });

    // Avoid errors if Chart.js did not load
    if (typeof Chart === "undefined") {
        console.error("Chart.js could not be loaded.");
        return;
    }

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    if (categoryChart) {
        categoryChart.destroy();
    }

    const incomeCanvas =
        document.getElementById("incomeExpenseChart");

    const categoryCanvas =
        document.getElementById("categoryChart");

    // Income vs Expense bar chart
    incomeExpenseChart = new Chart(incomeCanvas, {
        type: "bar",

        data: {
            labels: ["Income", "Expense"],

            datasets: [{
                label: "Amount",
                data: [totalIncome, totalExpense],
                backgroundColor: ["#22c55e", "#f87171"],
                borderRadius: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: "#94a3b8"
                    },
                    grid: {
                        color: "#26334c"
                    }
                },

                x: {
                    ticks: {
                        color: "#94a3b8"
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });

    // Category-wise expense doughnut chart
    const categories = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    categoryChart = new Chart(categoryCanvas, {
        type: "doughnut",

        data: {
            labels: categories.length
                ? categories
                : ["No Expenses"],

            datasets: [{
                data: values.length ? values : [1],

                backgroundColor: [
                    "#38bdf8",
                    "#818cf8",
                    "#f472b6",
                    "#facc15",
                    "#4ade80",
                    "#fb923c",
                    "#a78bfa",
                    "#2dd4bf"
                ],

                borderWidth: 0
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#cbd5e1"
                    }
                }
            }
        }
    });
}

// Start application
loadTransactions();
