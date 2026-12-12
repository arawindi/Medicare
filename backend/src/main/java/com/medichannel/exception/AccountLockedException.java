package com.medichannel.exception;

public class AccountLockedException extends RuntimeException {
    public AccountLockedException() { super("Account locked. Try again in 15 minutes."); }
}
