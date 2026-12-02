import {
  Asset,
  BASE_FEE,
  Horizon,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import type { StellarTransaction } from "@/lib/api";

export const STELLAR_TESTNET = {
  horizonUrl: "https://horizon-testnet.stellar.org",
  explorerUrl: "https://stellar.expert/explorer/testnet",
  network: "Stellar Testnet",
  networkPassphrase: Networks.TESTNET,
} as const;

export type ConnectedWallet = {
  address: string;
  network: string;
  networkPassphrase: string;
  balance: string | null;
};

export type SubmittedPayment = {
  hash: string;
  ledger: number | null;
  feeCharged: string | null;
  explorerUrl: string;
  horizonUrl: string;
};

export const LOCAL_STELLAR_TRANSACTIONS_KEY = "linkpay.local.stellar.transactions";

export function saveLocalStellarTransaction(transaction: StellarTransaction) {
  if (typeof window === "undefined") return;
  const existing = readLocalStellarTransactions();
  const next = [transaction, ...existing.filter((item) => item.stellar_hash !== transaction.stellar_hash)].slice(0, 50);
  localStorage.setItem(LOCAL_STELLAR_TRANSACTIONS_KEY, JSON.stringify(next));
}

export function readLocalStellarTransactions(): StellarTransaction[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_STELLAR_TRANSACTIONS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function freighterMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message?: string }).message || "Freighter rejected the request.");
  }
  return "Freighter rejected the request.";
}

export async function connectFreighter(): Promise<ConnectedWallet> {
  const freighter = await import("@stellar/freighter-api");
  const installed = await freighter.isConnected();
  if (installed.error) throw new Error(freighterMessage(installed.error));
  if (!installed.isConnected) {
    throw new Error("Freighter is not installed. Install the Freighter browser extension to connect a Testnet wallet.");
  }

  const access = await freighter.requestAccess();
  if (access.error || !access.address) throw new Error(freighterMessage(access.error));

  const details = await freighter.getNetworkDetails();
  if (details.error) throw new Error(freighterMessage(details.error));
  if (details.network && details.network.toLowerCase() !== "testnet") {
    throw new Error("Switch Freighter to Stellar Testnet before continuing.");
  }

  return {
    address: access.address,
    network: details.network || "TESTNET",
    networkPassphrase: details.networkPassphrase || Networks.TESTNET,
    balance: await loadNativeBalance(access.address),
  };
}

export async function loadNativeBalance(address: string) {
  try {
    const account = await new Horizon.Server(STELLAR_TESTNET.horizonUrl).loadAccount(address);
    const native = account.balances.find((balance) => balance.asset_type === "native");
    return native?.balance || null;
  } catch {
    return null;
  }
}

export async function submitTestnetPayment({
  sender,
  recipient,
  amount,
  memo,
}: {
  sender: string;
  recipient: string;
  amount: string;
  memo?: string;
}): Promise<SubmittedPayment> {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) throw new Error("Enter an amount greater than zero.");
  if (sender === recipient) throw new Error("Choose a different recipient.");

  const server = new Horizon.Server(STELLAR_TESTNET.horizonUrl);
  const sourceAccount = await server.loadAccount(sender);
  const transaction = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.payment({
      destination: recipient,
      asset: Asset.native(),
      amount: numericAmount.toFixed(7),
    }))
    .addMemo(Memo.text((memo || "LinkPay payment").slice(0, 28)));

  const built = transaction.setTimeout(180).build();
  const freighter = await import("@stellar/freighter-api");
  const signed = await freighter.signTransaction(built.toXDR(), {
    networkPassphrase: Networks.TESTNET,
    address: sender,
  });
  if (signed.error || !signed.signedTxXdr) throw new Error(freighterMessage(signed.error));

  const submitted = await server.submitTransaction(
    TransactionBuilder.fromXDR(signed.signedTxXdr, Networks.TESTNET),
  );
  const hash = submitted.hash;
  return {
    hash,
    ledger: submitted.ledger || null,
    feeCharged: null,
    explorerUrl: `${STELLAR_TESTNET.explorerUrl}/tx/${hash}`,
    horizonUrl: `${STELLAR_TESTNET.horizonUrl}/transactions/${hash}`,
  };
}
