import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ContactRound, Plus, Search, Users } from "lucide-react";
import { z } from "zod";
import { Input } from "../../components/ui";
import {
  Action,
  Avatar,
  Dialog,
  EmptyState,
  FieldControl,
  Notice,
  PageHeading,
  Pagination,
  Panel,
  Select,
  Skeleton,
} from "../../components/workspace-ui";
import { api, ApiError } from "../../lib/api";
import { queryClient } from "../../lib/query-client";
import {
  canManageCustomers,
  canWriteCustomers,
  customerDetail,
  customerKey,
  customerList,
  errorMessage,
  formatDate,
} from "./data";
import type { Customer } from "./data";

const customerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter at least 2 characters.").max(100),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => /^\+?[0-9]{7,15}$/.test(value.replace(/[\s\-()]/g, "")),
      "Enter a valid phone number.",
    ),
  email: z.union([
    z.literal(""),
    z.string().email("Enter a valid email address.").max(254),
  ]),
  address: z.string().trim().max(255),
  notes: z.string().trim().max(1000),
});

type CustomerFields = z.infer<typeof customerSchema>;
type Sort = "newest" | "oldest" | "name";
export type CustomerView =
  { type: "new" } | { type: "profile" | "edit" | "archive"; id: string };

export function CustomerTable({
  customers,
  onSelect,
}: {
  customers: Customer[];
  onSelect: (customer: Customer) => void;
}) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table customer-table">
        <thead>
          <tr>
            <th scope="col">Customer</th>
            <th scope="col">Phone</th>
            <th scope="col">Date added</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer, index) => (
            <tr
              key={customer.id}
              style={{ animationDelay: `${Math.min(index * 38, 190)}ms` }}
            >
              <td>
                <button
                  className="ui-table-person"
                  type="button"
                  aria-label={`Open profile for ${customer.fullName}`}
                  onClick={() => onSelect(customer)}
                >
                  <Avatar name={customer.fullName} />
                  <span>
                    <strong>{customer.fullName}</strong>
                    {customer.email && <small>{customer.email}</small>}
                  </span>
                </button>
              </td>
              <td data-label="Phone">{customer.phone}</td>
              <td data-label="Date added">{formatDate(customer.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Customers({
  businessId,
  role,
  onView,
}: {
  businessId: string;
  role: string;
  onView: (view: CustomerView) => void;
}) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<Sort>("newest");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [input]);
  const query = useQuery(
    customerList(
      businessId,
      page,
      search,
      sort === "name" ? "fullName" : "createdAt",
      sort === "newest" ? "desc" : "asc",
    ),
  );
  const pages = query.data?.meta.totalPages;
  useEffect(() => {
    if (pages !== undefined && page > Math.max(1, pages))
      setPage(Math.max(1, pages));
  }, [page, pages]);
  const add = canWriteCustomers(role) ? (
    <Action onClick={() => onView({ type: "new" })}>
      <Plus size={17} /> Add customer
    </Action>
  ) : undefined;
  return (
    <>
      <PageHeading
        title="Customers"
        description="Find contact details and notes for everyone your shop serves."
        action={add}
      />
      <Panel>
        <div className="workspace-panel-header customer-tools">
          <label className="ui-search">
            <Search size={17} />
            <span className="sr-only">Search customers</span>
            <Input
              placeholder="Search by name, email, or phone"
              value={input}
              maxLength={100}
              onChange={(event) => setInput(event.target.value)}
            />
          </label>
          <Select
            aria-label="Sort customers"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as Sort);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A to Z</option>
          </Select>
        </div>
        {query.isPending ? (
          <Skeleton />
        ) : query.isError ? (
          <div className="ui-panel-feedback">
            <Notice>{errorMessage(query.error)}</Notice>
            <Action tone="secondary" onClick={() => void query.refetch()}>
              Try again
            </Action>
          </div>
        ) : query.data.items.length ? (
          <CustomerTable
            customers={query.data.items}
            onSelect={(customer) =>
              onView({ type: "profile", id: customer.id })
            }
          />
        ) : (
          <EmptyState
            icon={Users}
            title={search ? "No matching customers" : "No customers yet"}
            description={
              search
                ? "Try a different name, email address, or phone number."
                : "Customer contacts and notes will appear here."
            }
            action={
              search ? (
                <Action tone="secondary" onClick={() => setInput("")}>
                  Clear search
                </Action>
              ) : (
                add
              )
            }
          />
        )}
        {query.data && (
          <Pagination
            page={page}
            pages={query.data.meta.totalPages}
            onChange={setPage}
          />
        )}
      </Panel>
    </>
  );
}

function CustomerForm({
  existing,
  busy,
  onSubmit,
}: {
  existing?: Customer;
  busy: boolean;
  onSubmit: (fields: CustomerFields) => Promise<void>;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form
      className="ui-form"
      noValidate
      onSubmit={async (event) => {
        event.preventDefault();
        const result = customerSchema.safeParse(
          Object.fromEntries(new FormData(event.currentTarget)),
        );
        if (!result.success) {
          setErrors(
            Object.fromEntries(
              result.error.issues.map((issue) => [
                String(issue.path[0]),
                issue.message,
              ]),
            ),
          );
          return;
        }
        setErrors({});
        try {
          await onSubmit(result.data);
        } catch (failure) {
          if (failure instanceof ApiError)
            setErrors(
              Object.fromEntries(
                failure.errors
                  .filter((issue) => issue.field)
                  .map((issue) => [issue.field!, issue.message]),
              ),
            );
        }
      }}
    >
      <div className="ui-form-pair">
        <FieldControl
          id="customer-name"
          label="Full name"
          error={errors.fullName}
        >
          <Input
            id="customer-name"
            name="fullName"
            autoComplete="off"
            defaultValue={existing?.fullName}
            maxLength={100}
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={
              errors.fullName ? "customer-name-help" : undefined
            }
          />
        </FieldControl>
        <FieldControl id="customer-phone" label="Phone" error={errors.phone}>
          <Input
            id="customer-phone"
            name="phone"
            type="tel"
            autoComplete="off"
            defaultValue={existing?.phone}
            maxLength={30}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "customer-phone-help" : undefined}
          />
        </FieldControl>
      </div>
      <FieldControl
        id="customer-email"
        label="Email (optional)"
        error={errors.email}
      >
        <Input
          id="customer-email"
          name="email"
          type="email"
          autoComplete="off"
          defaultValue={existing?.email ?? ""}
          maxLength={254}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "customer-email-help" : undefined}
        />
      </FieldControl>
      <FieldControl
        id="customer-address"
        label="Address (optional)"
        error={errors.address}
      >
        <Input
          id="customer-address"
          name="address"
          autoComplete="off"
          defaultValue={existing?.address ?? ""}
          maxLength={255}
        />
      </FieldControl>
      <FieldControl
        id="customer-notes"
        label="Notes (optional)"
        error={errors.notes}
      >
        <textarea
          className="ui-input"
          id="customer-notes"
          name="notes"
          defaultValue={existing?.notes ?? ""}
          rows={3}
          maxLength={1000}
        />
      </FieldControl>
      <footer className="ui-dialog-actions">
        <Action type="submit" busy={busy}>
          {busy ? "Saving…" : existing ? "Save changes" : "Add customer"}
        </Action>
      </footer>
    </form>
  );
}

export function CustomerDialog({
  view,
  businessId,
  role,
  onView,
  onClose,
  onSaved,
}: {
  view: CustomerView;
  businessId: string;
  role: string;
  onView: (view: CustomerView) => void;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const id = view.type === "new" ? "" : view.id;
  const query = useQuery({
    ...customerDetail(businessId, id),
    enabled: Boolean(id),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const customer = query.data;
  const title = {
    new: "Add a customer",
    profile: "Customer profile",
    edit: "Edit customer",
    archive: "Archive this customer?",
  }[view.type];
  async function save(fields: CustomerFields) {
    setBusy(true);
    setMessage("");
    try {
      await api(
        id
          ? `/api/v1/customers/${encodeURIComponent(id)}`
          : "/api/v1/customers",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify({
            ...fields,
            email: fields.email || (id ? null : undefined),
            address: fields.address || (id ? null : undefined),
            notes: fields.notes || (id ? null : undefined),
          }),
        },
      );
      void queryClient.invalidateQueries({ queryKey: customerKey(businessId) });
      onSaved(id ? "Customer updated." : "Customer added.");
    } catch (failure) {
      setMessage(errorMessage(failure));
      throw failure;
    } finally {
      setBusy(false);
    }
  }
  async function archive() {
    setBusy(true);
    setMessage("");
    try {
      await api(`/api/v1/customers/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      void queryClient.invalidateQueries({ queryKey: customerKey(businessId) });
      onSaved("Customer archived.");
    } catch (failure) {
      setMessage(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={title}
      description={
        view.type === "archive"
          ? "This removes the record from your customer directory."
          : undefined
      }
      busy={busy}
      onClose={onClose}
    >
      {message && <Notice>{message}</Notice>}
      {view.type === "new" && canWriteCustomers(role) && (
        <CustomerForm onSubmit={save} busy={busy} />
      )}
      {id && query.isPending && <Skeleton rows={2} />}
      {id && query.isError && <Notice>{errorMessage(query.error)}</Notice>}
      {customer && view.type === "edit" && canWriteCustomers(role) && (
        <CustomerForm existing={customer} onSubmit={save} busy={busy} />
      )}
      {customer && view.type === "archive" && canManageCustomers(role) && (
        <div className="ui-dialog-actions">
          <Action
            autoFocus
            tone="secondary"
            onClick={() => onView({ type: "profile", id })}
            disabled={busy}
          >
            Cancel
          </Action>
          <Action tone="danger" busy={busy} onClick={archive}>
            Archive customer
          </Action>
        </div>
      )}
      {customer && view.type === "profile" && (
        <>
          <div className="customer-profile-title">
            <Avatar name={customer.fullName} />
            <div>
              <h3>{customer.fullName}</h3>
              <p>Added {formatDate(customer.createdAt)}</p>
            </div>
          </div>
          <dl className="ui-details">
            <div>
              <dt>Phone</dt>
              <dd>{customer.phone}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{customer.email || "Not provided"}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{customer.address || "Not provided"}</dd>
            </div>
            <div>
              <dt>Notes</dt>
              <dd>{customer.notes || "No notes yet"}</dd>
            </div>
          </dl>
          <div className="ui-dialog-actions">
            {canManageCustomers(role) && (
              <Action
                tone="secondary"
                onClick={() => onView({ type: "archive", id })}
              >
                Archive
              </Action>
            )}
            {canWriteCustomers(role) && (
              <Action onClick={() => onView({ type: "edit", id })}>
                <ContactRound size={16} /> Edit customer
              </Action>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
