import { getCurrentUser } from "@/lib/auth";

import { logout } from "../actions";

export async function UserMenu() {
  const user = await getCurrentUser();
  const initials = user.full_name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex items-center gap-3 rounded-full bg-white/85 py-1.5 pr-1.5 pl-1.5 shadow-sm backdrop-blur sm:pl-3">
      <span className="flex size-8 items-center justify-center rounded-full bg-sky-500 text-xs font-semibold text-white sm:hidden">
        {initials}
      </span>
      <div className="hidden text-right leading-tight sm:block">
        <p className="text-sm font-medium text-slate-800">{user.full_name}</p>
        <p className="text-xs text-slate-500 capitalize">{user.role}</p>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
