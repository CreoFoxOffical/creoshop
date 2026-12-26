import { useEffect, useState } from "react";
import {
  loginMethods, requestMobile, verifyMobile, disconnectMobile, googleStart,
  sendCode, privacyProfile, updatePrivacy, eraseCustomer,
} from "./orders";

export function OtherAccess({login, changed}: {
  login: boolean;
  changed: () => Promise<void>;
}) {
  const [options,setOptions] = useState<Awaited<ReturnType<typeof loginMethods>>>();
  const [sent,setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  useEffect(() => {loginMethods().then(setOptions).catch(() => setMessage("Unable to load sign-in options."));},[]);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch {setMessage("Could not complete this request. Try again.");}
    finally {setBusy(false);}
  }
  return (
    <div className="space-y-3">
      {login && options?.google && (
        <button type="button" disabled={busy} onClick={() => run(async () => {
          const url=await googleStart();
          if (url) window.location.assign(url);
          else setMessage("Google sign-in unavailable.");
        })}>Continue with Google</button>
      )}
      {options?.phone && (
        <details className="my-2 rounded-lg border p-3">
          <summary className="cursor-pointer font-semibold">
            {login ? "Sign in with mobile" : "Mobile sign-in"}
          </summary>
          {!login && options.linked ? <>
            <p>Linked phone ending in {options.linked.slice(-4)}</p>
            <button type="button" disabled={busy} onClick={() => run(async () => {
              if (await disconnectMobile()) setOptions(await loginMethods());
              else setMessage("Verify your email first.");
            })}>Remove mobile sign-in</button>
          </> : (
            <form className="checkout" onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              void run(async () => {
                if (!sent) {
                  const error = await requestMobile(String(data.get("phone")), login);
                  if (error) setMessage(error);
                  else setSent(true);
                } else if (await verifyMobile(String(data.get("otp")))) {
                  setSent(false);
                  if (login) await changed();
                  else setOptions(await loginMethods());
                } else setMessage("Code invalid, expired or unavailable.");
              });
            }}>
              <p>{login ? "Use the number linked in your account." : "Verify email first, then link a phone you control."}</p>
              <label>Mobile for sign-in (+91)
                <input name="phone" required readOnly={sent} inputMode="tel" pattern="[6-9][0-9]{9}" maxLength={10}/>
              </label>
              {sent && (
                <label>SMS code
                  <input name="otp" required inputMode="numeric" autoComplete="one-time-code"
                    pattern="[0-9]{6}" maxLength={6}/>
                </label>
              )}
              <button disabled={busy}>{sent ? "Confirm mobile code" : "Send mobile code"}</button>
              {sent && <button type="button" disabled={busy} onClick={()=>setSent(false)}>Change number or resend</button>}
            </form>
          )}
        </details>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export function Privacy({changed}:{changed:()=>Promise<void>}) {
  const [settings,setSettings] = useState<Awaited<ReturnType<typeof privacyProfile>>>();
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  async function submit(data: FormData, remove = false) {
    setBusy(true);
    setMessage("");
    try {
      if (remove) {
        const error = await eraseCustomer(String(data.get("confirmation")),String(data.get("eraseCode")));
        if (error) setMessage(error);
        else {localStorage.removeItem("marketplace-recent-searches"); await changed();}
      } else {
        await updatePrivacy(data);
        setSettings(await privacyProfile());
        setMessage("Preferences saved.");
      }
    } catch {setMessage("Sign in again to manage privacy.");}
    finally {setBusy(false);}
  }
  return (
    <details className="my-3 rounded-xl border p-3" onToggle={(e)=>{
      if (e.currentTarget.open) privacyProfile().then(setSettings).catch(()=>setMessage("Sign in again."));
    }}>
      <summary className="font-semibold cursor-pointer">Privacy and notifications</summary>
      {settings && (
        <>
          <form className="checkout my-3" onSubmit={(e)=>{e.preventDefault();void submit(new FormData(e.currentTarget));}}>
            <label><input type="checkbox" style={{width:"auto"}} name="history" defaultChecked={settings.history}/> Remember recently viewed items</label>
            <p>Turning this off clears your account viewing history.</p>
            <label><input type="checkbox" style={{width:"auto"}} name="email" defaultChecked={settings.email}/> Email order updates to my verified email</label>
            {settings.linked && <label><input type="checkbox" style={{width:"auto"}} name="sms" defaultChecked={settings.sms}/> Text order updates to my linked mobile</label>}
            <button disabled={busy}>Save preferences</button>
          </form>
          <details>
            <summary className="cursor-pointer text-red-700">Delete personal account</summary>
            <p>This permanently removes your sign-in, profile, bag, addresses, membership and saved activity. Order records and public contributions are retained without your account link. You lose access to orders and returns. Resolve open orders first.</p>
            <form className="checkout" onSubmit={(e)=>{e.preventDefault();void submit(new FormData(e.currentTarget),true);}}>
              <button type="button" disabled={busy} onClick={async()=>{
                setBusy(true);
                try {setMessage((await sendCode()) || "Check your email for your code.");}
                catch {setMessage("Could not send a code.");}
                finally {setBusy(false);}
              }}>Send confirmation email</button>
              <label>Deletion code<input name="eraseCode" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6}/></label>
              <label>Type DELETE to confirm<input required name="confirmation" pattern="DELETE"/></label>
              <button disabled={busy} className="text-red-700">Delete my account permanently</button>
            </form>
          </details>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </details>
  );
}
