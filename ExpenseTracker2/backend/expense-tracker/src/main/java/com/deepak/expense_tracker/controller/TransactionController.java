
package com.deepak.expense_tracker.controller;

import com.deepak.expense_tracker.Transaction;
import com.deepak.expense_tracker.service.TransactionService;

import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import jakarta.validation.Valid;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "*")
@Validated
public class TransactionController {

    private final TransactionService service;

    public TransactionController(TransactionService service) {
        this.service = service;
    }

    // Add Transaction
    @PostMapping
    public Transaction addTransaction(
            @Valid @RequestBody Transaction transaction) {

        return service.addTransaction(transaction);
    }

    // Get All Transactions
    @GetMapping
    public List<Transaction> getAllTransactions() {

        return service.getAllTransactions();
    }

    // Delete Transaction
    @DeleteMapping("/{id}")
    public void deleteTransaction(@PathVariable Long id) {

        service.deleteTransaction(id);
    }

    // Update Transaction
    @PutMapping("/{id}")
    public Transaction updateTransaction(
            @PathVariable Long id,
            @Valid @RequestBody Transaction transaction) {

        return service.updateTransaction(id, transaction);
    }
}
