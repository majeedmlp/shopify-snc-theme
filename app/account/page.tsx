import { redirect } from "next/navigation";

import { isCustomerAccountConfigured } from "@/app/lib/customer-account/config";
import { queryCustomerAccount } from "@/app/lib/customer-account/client";
import {
  CUSTOMER_OVERVIEW_QUERY,
  type CustomerOverview,
} from "@/app/lib/customer-account/queries";
import {
  isAccessTokenExpired,
  readCustomerSession,
} from "@/app/lib/customer-account/session";
import { LOCALE } from "@/app/lib/i18n";
import { formatPrice } from "@/app/lib/money";

export const dynamic = "force-dynamic";

const RETURN_TO = "/account";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function AccountSetupNotice() {
  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">
        Customer accounts aren&apos;t configured yet
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        To let shoppers sign in, this storefront needs New Customer Accounts
        credentials from your Shopify admin.
      </p>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
        <li>
          In Shopify admin, open the Headless (or Hydrogen) sales channel and
          find the <strong>Customer Account API</strong> credentials.
        </li>
        <li>
          Add <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">/account/authorize</code>{" "}
          as a Callback URI and your site root as a Logout URI.
        </li>
        <li>
          Set{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">CUSTOMER_ACCOUNT_API_CLIENT_ID</code>,{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">CUSTOMER_ACCOUNT_API_CLIENT_SECRET</code>,
          and{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">CUSTOMER_ACCOUNT_SESSION_SECRET</code>{" "}
          in <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">.env.local</code>, then restart the
          dev server.
        </li>
      </ol>
    </main>
  );
}

export default async function AccountPage() {
  if (!isCustomerAccountConfigured()) {
    return <AccountSetupNotice />;
  }

  const session = await readCustomerSession();
  if (!session) {
    redirect(`/account/login?return_to=${encodeURIComponent(RETURN_TO)}`);
  }
  if (isAccessTokenExpired(session)) {
    redirect(`/account/refresh?return_to=${encodeURIComponent(RETURN_TO)}`);
  }

  const result = await queryCustomerAccount<CustomerOverview>(
    session.accessToken,
    CUSTOMER_OVERVIEW_QUERY,
  );

  // Token rejected server-side (revoked/expired) — try a refresh round-trip.
  if (result.status === 401) {
    redirect(`/account/refresh?return_to=${encodeURIComponent(RETURN_TO)}`);
  }

  const customer = result.data?.customer;
  if (!customer) {
    return (
      <main className="mx-auto flex max-w-3xl flex-1 flex-col gap-4 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">Your account</h1>
        <p className="text-sm text-zinc-500">
          We couldn&apos;t load your account details right now. Please try again
          in a moment.
        </p>
        <div>
          <a
            href="/account/logout"
            className="text-sm text-zinc-500 underline hover:text-foreground"
          >
            Sign out
          </a>
        </div>
      </main>
    );
  }

  const orders = customer.orders.nodes;
  const greetingName = customer.firstName ?? customer.displayName;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {greetingName ? `Hi, ${greetingName}` : "Your account"}
        </h1>
        <a
          href="/account/logout"
          className="text-sm text-zinc-500 underline hover:text-foreground"
        >
          Sign out
        </a>
      </div>

      <section className="mb-10 rounded-lg border border-zinc-200 p-5 dark:border-zinc-800">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Profile
        </h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-zinc-500">Name</dt>
          <dd>{customer.displayName || "—"}</dd>
          <dt className="text-zinc-500">Email</dt>
          <dd>{customer.emailAddress?.emailAddress ?? "—"}</dd>
          {customer.defaultAddress?.formatted?.length ? (
            <>
              <dt className="text-zinc-500">Default address</dt>
              <dd>
                <address className="not-italic">
                  {customer.defaultAddress.formatted.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </address>
              </dd>
            </>
          ) : null}
        </dl>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">
          Recent orders
        </h2>
        {orders.length === 0 ? (
          <p className="text-sm text-zinc-500">
            You haven&apos;t placed any orders yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li
                key={order.id}
                className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{order.name}</span>
                  <span className="text-sm text-zinc-500">
                    {formatDate(order.processedAt)}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  <span>{formatPrice(order.totalPrice)}</span>
                  {order.financialStatus ? (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs uppercase tracking-wide dark:bg-zinc-800">
                      {order.financialStatus.toLowerCase()}
                    </span>
                  ) : null}
                </div>
                {order.lineItems.nodes.length ? (
                  <ul className="mt-2 text-sm text-zinc-500">
                    {order.lineItems.nodes.map((item, index) => (
                      <li key={`${order.id}-${index}`}>
                        {item.quantity} × {item.title}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
