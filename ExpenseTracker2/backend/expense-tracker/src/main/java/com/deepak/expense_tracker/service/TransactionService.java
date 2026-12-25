
package com.deepak.expense_tracker.service;

import com.deepak.expense_tracker.Transaction;
import com.deepak.expense_tracker.repository.TransactionRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository repository;

    public TransactionService(TransactionRepository repository) {
        this.repository = repository;
    }

    public Transaction addTransaction(Transaction transaction) {
        return repository.save(transaction);
    }

    public List<Transaction> getAllTransactions() {
        return repository.findAll();
    }

    public void deleteTransaction(Long id) {

        Transaction existing = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found"));

        repository.delete(existing);
    }

    public Transaction updateTransaction(
            Long id, Transaction newTransaction) {

        Transaction existing = repository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found"));

        existing.setTitle(newTransaction.getTitle());
        existing.setAmount(newTransaction.getAmount());
        existing.setType(newTransaction.getType());
        existing.setCategory(newTransaction.getCategory());
        existing.setDescription(newTransaction.getDescription());
        existing.setDate(newTransaction.getDate());

        return repository.save(existing);
    }
}
