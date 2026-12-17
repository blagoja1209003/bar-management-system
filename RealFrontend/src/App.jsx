import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { SignIn } from './pages/access/SignIn';
import { NotFound } from './pages/access/NotFound';
import { TabletNotRegistered } from './pages/access/TabletNotRegistered';

import { StationConfig } from './pages/worker/StationConfig';
import { WorkQueue } from './pages/worker/WorkQueue';

import { ManagementLayout } from './layouts/ManagementLayout';
import { TabletRegistration } from './pages/management/TabletRegistration';
import { Overview } from './pages/management/Overview';
import { Products } from './pages/management/Products';
import { Employees } from './pages/management/Employees';
import { ShiftsAndTime } from './pages/management/ShiftsAndTime';
import { AddEmployee } from './pages/management/AddEmployee';
import { AddStation } from './pages/management/AddStation';
import { AddMenuCategory } from './pages/management/AddMenuCategory';
import { AddMenuItem } from './pages/management/AddMenuItem';
import { CategoryRouting } from './pages/management/CategoryRouting';
import {ManageEmployees} from './pages/management/ManageEmployees'
import {ManageStations} from './pages/management/ManageStations'
import {ManageMenu} from './pages/management/ManageMenu'
import {ManageTablets} from './pages/management/ManageTablets'


import { GuestLayout } from './layouts/GuestLayout';
import { Review } from './pages/guest/Review';

import { RequireAccess } from './routes/RequireAccess';
import { ServerConnectionBanner } from './components/ui/ServerConnectionBanner';

function App() {
  return (
    <>
      <ServerConnectionBanner />

      <Routes>
      {/* Public access */}
      <Route
        path="/sign-in"
        element={<SignIn />}
      />

      <Route
        path="/tablet-not-registered"
        element={<TabletNotRegistered />}
      />

      {/* Guest flow */}
      <Route
        path="/guest"
        element={<GuestLayout />}
      >
        <Route index element={<Review />} />

        <Route
          path="guest-review"
          element={<Review />}
        />
      </Route>

      {/* Management flow */}
      <Route
        element={
          <RequireAccess allowedMode="management" />
        }
      >
        <Route
          path="/tablet-registration"
          element={<TabletRegistration />}
        />

        <Route
          path="/management"
          element={<ManagementLayout />}
        >
          <Route index element={<Overview />} />

          <Route
            path="overview"
            element={<Overview />}
          />

          <Route
            path="products"
            element={
              <Navigate
                to="product-ranking"
                replace
              />
            }
          />

          <Route
            path="products/:graphType"
            element={<Products />}
          />

          <Route
            path="employees"
            element={
              <Navigate
                to="employee-dashboard"
                replace
              />
            }
          />

          <Route
            path="employees/:graphType"
            element={<Employees />}
          />

          <Route
            path="shifts-and-time"
            element={
              <Navigate
                to="demand-heatmap"
                replace
              />
            }
          />

          <Route
            path="shifts-and-time/:graphType"
            element={<ShiftsAndTime />}
          />
          <Route
            path="manage/employees/*"
            element={<ManageEmployees />}
          />
          <Route
            path="manage/stations/*"
            element={<ManageStations />}
          />
          <Route
            path="manage/menu/*"
            element={<ManageMenu />}
          />
          <Route
            path="manage/tablets/*"
            element={<ManageTablets />}
          />
          <Route
            path="add-employee"
            element={<AddEmployee />}
          />

          <Route
            path="add-station"
            element={<AddStation />}
          />

          <Route
            path="add-menu-category"
            element={<AddMenuCategory />}
          />

          <Route
            path="category-routing"
            element={<CategoryRouting />}
          />

          <Route
            path="add-menu-item"
            element={<AddMenuItem />}
          />
        </Route>
      </Route>

      {/* Worker flow */}
      <Route
        element={
          <RequireAccess allowedMode="worker" />
        }
      >
        <Route
          path="/station-config"
          element={<StationConfig />}
        />

        <Route
          path="/work"
          element={<WorkQueue />}
        />
      </Route>

      <Route
        path="*"
        element={<NotFound />}
      />
      </Routes>
    </>
  );
}

export default App;
