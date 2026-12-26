import { useState } from "react";
import { acceptInvitation, rewards, sendPass } from "./orders";

export function Rewards() {
  const [info, setInfo] = useState<Awaited<ReturnType<typeof rewards>>>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  async function refresh() {
    setBusy(true);
    try {
      setInfo(await rewards());
      setKey((old) => old || crypto.randomUUID());
    } catch {
      setNotice("Could not load rewards.");
    } finally {setBusy(false);}
  }
  async function submit(form: HTMLFormElement, gift: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const value = String(new FormData(form).get("value") ?? "");
      const error = gift ? await sendPass(value,key) : await acceptInvitation(value);
      if (!error) {
        form.reset();
        if (gift) setKey(crypto.randomUUID());
        await refresh();
      }
      setNotice(error || (gift ? "Pass sent." : "Invitation accepted."));
    } catch {
      setNotice("Refresh your account to check the balance.");
    } finally {setBusy(false);}
  }
  return (
    <details className="my-3 rounded-xl border p-3" onToggle={(e) => {
      if (e.currentTarget.open) void refresh();
    }}>
      <summary className="cursor-pointer font-semibold">Rewards and referrals</summary>
      {info === null && <p>Verify your email to collect delivery passes.</p>}
      {info && (
        <div className="space-y-3 mt-3">
          <div className="rounded-xl bg-blue-50 p-3">
            <strong>{info.points} points · {info.available} delivery passes</strong>
            <p>One pass covers the full delivery fee at demo checkout, including express. Passes have no cash value.</p>
          </div>
          <p>Earn 50 points per delivered order. Returns reverse points. 100 points unlock one pass.</p>
          <p>Share this code before a friend’s first order. They receive 100 points on joining. You get 100 when their first eligible order arrives.</p>
          <code className="block select-all break-all p-2 bg-slate-100">{info.code}</code>
          <p>{info.earned} eligible orders · {info.qualified} qualifying referrals · {info.received} gifts received · {info.sent} sent · {info.orders} used</p>
          {!info.welcome && !info.earned && <form className="checkout" onSubmit={(e) => {
            e.preventDefault();void submit(e.currentTarget,false);
          }}>
            <label>Invitation code<input name="value" required maxLength={16}/></label>
            <button disabled={busy}>Accept invitation</button>
          </form>}
          {info.available > 0 && <form className="checkout" onSubmit={(e) => {
            e.preventDefault();void submit(e.currentTarget,true);
          }}>
            <label>Recipient’s verified email<input type="email" required name="value" maxLength={254}/></label>
            <button disabled={busy}>Gift one delivery pass</button>
          </form>}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
    </details>
  );
}

