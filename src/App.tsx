/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useSearchParams } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { recordVisit } from './lib/pageViews';
import Layout from './components/Layout';
import { LogoEmblem } from './components/Cherry';
import ProtectedRoute from './components/ProtectedRoute';

// v24.19 (F11): the update modal — and the whole version history it
// imports — loads on demand instead of in the entry chunk. It renders
// nothing until it opens, so first paint does not wait for it. Named
// export, so map to `default` for React.lazy (the modal file itself is
// untouched). The modal's listeners register once its chunk loads, so
// an event fired before then is only picked up when main.tsx re-dispatches
// it (every 5 min, on focus/visibility, and on controllerchange).
const VersionUpdateModal = lazy(() =>
  import('./components/VersionUpdateModal').then((m) => ({ default: m.VersionUpdateModal }))
);

// Lazy Loading ဖြင့် Page တစ်ခုချင်းစီကို ခွဲထုတ်ခြင်း (App ပိုမြန်လာမည်)
const Home = lazy(() => import('./pages/Home'));
const Announcements = lazy(() => import('./pages/Announcements'));
const AnnouncementDetail = lazy(() => import('./pages/AnnouncementDetail'));
const Contacts = lazy(() => import('./pages/Contacts'));
const NationwideSchools = lazy(() => import('./pages/NationwideSchools'));
// v24.42: the colleges are the ကောလိပ်များ tab of the nationwide page
// now (same precached chunk, still offline). The old /private-colleges
// address — shared links included — keeps working: it redirects to
// that tab, carrying any ?search= with it.
const PrivateCollegesRedirect = () => {
  const [params] = useSearchParams();
  const search = params.get('search');
  return (
    <Navigate
      to={`/nationwide-schools?tab=colleges${search ? `&search=${encodeURIComponent(search)}` : ''}`}
      replace
    />
  );
};
const EducationLaws = lazy(() => import('./pages/EducationLaws'));
const EducationLawReader = lazy(() => import('./pages/EducationLawReader'));
const SchoolDetail = lazy(() => import('./pages/SchoolDetail'));
const Associations = lazy(() => import('./pages/Associations'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const VersionHistory = lazy(() => import('./pages/VersionHistory'));
const Help = lazy(() => import('./pages/Help'));
const Sports = lazy(() => import('./pages/Sports'));
const SportsRules = lazy(() => import('./pages/SportsRules')); // v24.39: precached chunk, rules work offline
const Documents = lazy(() => import('./pages/Documents'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Events = lazy(() => import('./pages/Events'));
const ExamTimetable = lazy(() => import('./pages/ExamTimetable')); // v24.42: precached chunk, timetable works offline
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const Receipt = lazy(() => import('./pages/Receipt'));
const SchoolLogin = lazy(() => import('./pages/SchoolLogin'));
const SchoolPortal = lazy(() => import('./pages/SchoolPortal'));
const MedalTally = lazy(() => import('./pages/MedalTally'));
const Chat = lazy(() => import('./pages/Chat'));
const Admin = lazy(() => import('./pages/Admin'));
const Login = lazy(() => import('./pages/Login'));

const PageLoader = () => (
  <div className="flex flex-col items-center justify-center gap-4 min-h-screen bg-slate-50">
    {/* v24.34: the emblem while a page loads, spinner kept below it. */}
    <span className="bg-white p-1.5 rounded-2xl ring-1 ring-pink-200 shadow-xs">
      <LogoEmblem className="w-28 rounded-xl" eager />
    </span>
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600"></div>
  </div>
);

export default function App() {
  // v24.17 (Visitor Tracking): one visit per session per day, recorded
  // fire-and-forget. main.tsx does NOT use StrictMode (verified:
  // createRoot(...).render(<App />)), so this effect runs once per app
  // load; recordVisit() also dedups itself (module flag + sessionStorage
  // flag), so even a double-invoke writes only once. Never blocks render.
  useEffect(() => {
    recordVisit();
  }, []);

  return (
    <BrowserRouter>
      <DataProvider>
        <Suspense fallback={null}>
          <VersionUpdateModal />
        </Suspense>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="announcements" element={<Announcements />} />
              <Route path="sports" element={<Sports />} />
              <Route path="sports/rules" element={<SportsRules />} />
              <Route path="sports/rules/:id" element={<SportsRules />} />
              <Route path="medals" element={<MedalTally />} />
              <Route path="documents" element={<Documents />} />
              <Route path="gallery" element={<Gallery />} />
              <Route path="events" element={<Events />} />
              <Route path="exam-timetable" element={<ExamTimetable />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="receipt/:id" element={<Receipt />} />
              <Route path="school-login" element={<SchoolLogin />} />
              <Route path="school-portal" element={<SchoolPortal />} />
              <Route path="announcements/:id" element={<AnnouncementDetail />} />
              <Route path="associations" element={<Associations />} />
              <Route path="contacts" element={<Contacts />} />
              <Route path="nationwide-schools" element={<NationwideSchools />} />
              <Route path="private-colleges" element={<PrivateCollegesRedirect />} />
              <Route path="education-laws" element={<EducationLaws />} />
              <Route path="education-laws/read/:id" element={<EducationLawReader />} />
              {/* v24.36 (audit R2): the same reader for any other PDF this app serves (documents, attachments) — ?src= is re-validated same-origin .pdf inside. */}
              <Route path="read-pdf" element={<EducationLawReader />} />
              <Route path="schools/:id" element={<SchoolDetail />} />
              <Route path="chat" element={<Chat />} />
              <Route path="versions" element={<VersionHistory />} />
              <Route path="help" element={<Help />} />
              <Route path="login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route path="admin" element={<Admin />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </DataProvider>
    </BrowserRouter>
  );
}
