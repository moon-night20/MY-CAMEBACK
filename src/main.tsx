import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AccountGate from "./AccountGate";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AccountGate>
      {(account, signOut) => <App accountUserId={account.userId} accountProfile={account.profile} onSignOut={signOut} />}
    </AccountGate>
  </React.StrictMode>,
);
