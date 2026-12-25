
package com.deepak.expense_tracker.repository;

import com.deepak.expense_tracker.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TransactionRepository
        extends JpaRepository<Transaction, Long> {

}
