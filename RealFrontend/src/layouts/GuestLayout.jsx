import { Outlet } from "react-router-dom";

export function GuestLayout(){
return(<>
  <div className="bg-role-guest">
  <h1>Welcome Guest</h1>
  <h1>Thank you for your time!</h1>
  </div>
  <Outlet/>
</>
);
}