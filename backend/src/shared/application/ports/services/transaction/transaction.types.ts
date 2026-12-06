export const transactionContextBrand: unique symbol = Symbol('TransactionContext');

export interface TransactionContext {
    readonly [transactionContextBrand]: true;
}
