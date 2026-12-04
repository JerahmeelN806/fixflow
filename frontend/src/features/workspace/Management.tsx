import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Store, UserRound, UserRoundPlus, Users } from "lucide-react";
import type { Me } from "../auth/auth";
import { meKey } from "../auth/auth";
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
  Status,
} from "../../components/workspace-ui";
import { api, ApiError } from "../../lib/api";
import { queryClient } from "../../lib/query-client";
import {
  currentBusiness,
  errorMessage,
  formatDate,
  roleLabel,
  teamKey,
  teamList,
} from "./data";
import type { Business, Member, Role } from "./data";

type Workspace = NonNullable<Me["business"]>;
type TeamAction =
  { kind: "invite" } | { kind: "edit" | "remove"; member: Member };
const roles = ["MANAGER", "RECEPTIONIST", "TECHNICIAN"] as const;

export function Team({
  business,
  user,
  notify,
}: {
  business: Workspace;
  user: Me["user"];
  notify: (message: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<TeamAction>();
  const query = useQuery(teamList(business.id, page));
  const allowedRoles =
    business.role === "OWNER"
      ? roles
      : roles.filter((role) => role !== "MANAGER");
  const canManage = (member: Member) =>
    user.id !== member.user.id &&
    allowedRoles.some((role) => role === member.role);
  const add = (
    <Action onClick={() => setAction({ kind: "invite" })}>
      <UserRoundPlus size={17} /> Add team member
    </Action>
  );
  return (
    <>
      <PageHeading
        title="Team"
        description="Manage who can access this workspace and what they can do."
        action={add}
      />
      <Panel>
        <div className="workspace-panel-header">
          <div>
            <h2>Workspace members</h2>
            <p>Roles control access to business and customer records.</p>
          </div>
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
          <div className="ui-table-wrap">
            <table className="ui-table team-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="ui-table-person">
                        <Avatar name={member.user.name} />
                        <span>
                          <strong>
                            {member.user.name}
                            {user.id === member.user.id ? " (you)" : ""}
                          </strong>
                          <small>{member.user.email}</small>
                        </span>
                      </div>
                    </td>
                    <td data-label="Role">
                      <Status>{roleLabel(member.role)}</Status>
                    </td>
                    <td data-label="Joined">{formatDate(member.createdAt)}</td>
                    <td>
                      {canManage(member) && (
                        <div className="table-actions">
                          <Action
                            tone="secondary"
                            onClick={() => setAction({ kind: "edit", member })}
                          >
                            Edit role
                          </Action>
                          <Action
                            tone="quiet"
                            onClick={() =>
                              setAction({ kind: "remove", member })
                            }
                          >
                            Remove
                          </Action>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="No members on this page"
            description="Add someone who already has a FixFlow account."
            action={add}
          />
        )}
        {query.data && (
          <Pagination
            page={page}
            pages={Math.ceil(query.data.total / query.data.limit)}
            onChange={setPage}
          />
        )}
      </Panel>
      {action && (
        <TeamDialog
          action={action}
          allowedRoles={allowedRoles}
          onClose={() => setAction(undefined)}
          onSaved={(message) => {
            setAction(undefined);
            if (
              action.kind === "remove" &&
              query.data?.items.length === 1 &&
              page > 1
            )
              setPage(page - 1);
            void queryClient.invalidateQueries({
              queryKey: teamKey(business.id),
            });
            notify(message);
          }}
        />
      )}
    </>
  );
}

function TeamDialog({
  action,
  allowedRoles,
  onClose,
  onSaved,
}: {
  action: TeamAction;
  allowedRoles: readonly Exclude<Role, "OWNER">[];
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const invite = action.kind === "invite";
  const remove = action.kind === "remove";
  async function submit(values?: FormData) {
    setError("");
    setBusy(true);
    try {
      if (action.kind === "invite") {
        await api("/api/v1/members/invite", {
          method: "POST",
          body: JSON.stringify({
            email: String(values?.get("email")).trim(),
            role: values?.get("role"),
          }),
        });
      } else {
        await api(
          `/api/v1/members/${encodeURIComponent(action.member.id)}`,
          remove
            ? { method: "DELETE" }
            : {
                method: "PATCH",
                body: JSON.stringify({ role: values?.get("role") }),
              },
        );
      }
      onSaved(
        invite
          ? "Team member added."
          : remove
            ? "Workspace access removed."
            : "Team role updated.",
      );
    } catch (failure) {
      setError(
        invite && failure instanceof ApiError && failure.status === 404
          ? "No FixFlow account uses that email. Ask your teammate to register first."
          : errorMessage(failure),
      );
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={
        invite
          ? "Add team member"
          : remove
            ? "Remove workspace access?"
            : "Edit team role"
      }
      description={
        action.kind === "invite"
          ? "Use the email address on your teammate’s existing FixFlow account."
          : remove
            ? `${action.member.user.name} will lose access to this workspace.`
            : action.member.user.name
      }
      busy={busy}
      onClose={onClose}
    >
      {error && <Notice>{error}</Notice>}
      {remove ? (
        <div className="ui-dialog-actions">
          <Action tone="secondary" autoFocus onClick={onClose} disabled={busy}>
            Cancel
          </Action>
          <Action tone="danger" busy={busy} onClick={() => void submit()}>
            Remove member
          </Action>
        </div>
      ) : (
        <form
          className="ui-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(new FormData(event.currentTarget));
          }}
        >
          {invite && (
            <FieldControl id="member-email" label="Email address">
              <Input
                id="member-email"
                name="email"
                type="email"
                required
                maxLength={254}
                placeholder="teammate@example.com"
              />
            </FieldControl>
          )}
          <FieldControl id="member-role" label="Role">
            <Select
              id="member-role"
              name="role"
              defaultValue={
                action.kind === "edit" ? action.member.role : "TECHNICIAN"
              }
            >
              {allowedRoles.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role)}
                </option>
              ))}
            </Select>
          </FieldControl>
          <div className="ui-dialog-actions">
            <Action type="submit" busy={busy}>
              {busy ? "Saving…" : invite ? "Add team member" : "Save role"}
            </Action>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function BusinessSettingsForm({
  business,
  notify,
}: {
  business: Business;
  notify: (message: string) => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="ui-form business-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        setMessage("");
        if (String(values.name).trim().length < 2) {
          setMessage("Enter at least 2 characters for the business name.");
          return;
        }
        setBusy(true);
        try {
          const updated = await api<Omit<Business, "myRole">>(
            "/api/v1/businesses/current",
            { method: "PATCH", body: JSON.stringify(values) },
          );
          queryClient.setQueryData(currentBusiness(business.id).queryKey, {
            ...updated,
            myRole: business.myRole,
          });
          void queryClient.invalidateQueries({ queryKey: meKey });
          notify("Business details saved.");
        } catch (failure) {
          setMessage(errorMessage(failure));
        } finally {
          setBusy(false);
        }
      }}
    >
      {message && <Notice>{message}</Notice>}
      <FieldControl id="business-name" label="Business name">
        <Input
          id="business-name"
          name="name"
          required
          minLength={2}
          maxLength={100}
          defaultValue={business.name}
        />
      </FieldControl>
      <FieldControl id="business-phone" label="Phone (optional)">
        <Input
          id="business-phone"
          name="phone"
          type="tel"
          maxLength={30}
          defaultValue={business.phone ?? ""}
        />
      </FieldControl>
      <FieldControl id="business-address" label="Address (optional)">
        <Input
          id="business-address"
          name="address"
          maxLength={255}
          defaultValue={business.address ?? ""}
        />
      </FieldControl>
      <Action type="submit" busy={busy}>
        {busy ? "Saving…" : "Save changes"}
      </Action>
    </form>
  );
}

export function Settings({
  business,
  user,
  notify,
}: {
  business: Workspace;
  user: Me["user"];
  notify: (message: string) => void;
}) {
  const query = useQuery(currentBusiness(business.id));
  return (
    <>
      <PageHeading
        title="Settings"
        description="Review your business information and account details."
      />
      <div className="workspace-settings">
        <Panel>
          <div className="workspace-panel-header">
            <span className="ui-icon">
              <Store size={19} />
            </span>
            <div>
              <h2>Business details</h2>
              <p>
                {business.role === "OWNER"
                  ? "Keep your shop’s details up to date."
                  : "Your workspace owner can edit these details."}
              </p>
            </div>
          </div>
          {query.isPending ? (
            <Skeleton rows={3} />
          ) : query.isError ? (
            <div className="ui-panel-feedback">
              <Notice>{errorMessage(query.error)}</Notice>
              <Action tone="secondary" onClick={() => void query.refetch()}>
                Try again
              </Action>
            </div>
          ) : business.role === "OWNER" ? (
            <BusinessSettingsForm business={query.data} notify={notify} />
          ) : (
            <dl className="ui-details">
              <div>
                <dt>Business name</dt>
                <dd>{query.data.name}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{query.data.phone || "Not provided"}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{query.data.address || "Not provided"}</dd>
              </div>
            </dl>
          )}
        </Panel>
        <Panel>
          <div className="workspace-panel-header">
            <span className="ui-icon">
              <UserRound size={19} />
            </span>
            <div>
              <h2>Your account</h2>
              <p>Account and workspace access details.</p>
            </div>
          </div>
          <dl className="ui-details">
            <div>
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Workspace role</dt>
              <dd>
                <Status>{roleLabel(business.role)}</Status>
              </dd>
            </div>
          </dl>
        </Panel>
      </div>
    </>
  );
}
