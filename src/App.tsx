import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AppDataProvider } from './contexts/AppDataContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { UserLayout } from './layouts/UserLayout';
import { AdminLayout } from './layouts/AdminLayout';

// User Pages
import { DashboardPage } from './pages/user/DashboardPage';
import { CategoriesPage } from './pages/user/CategoriesPage';
import { HistoryPage } from './pages/user/HistoryPage';
import { ProfilePage } from './pages/user/ProfilePage';
import { VideoToolsPage } from './pages/user/VideoToolsPage';
import { AudioToolsPage } from './pages/user/AudioToolsPage';
import { OtherUtilitiesPage } from './pages/user/OtherUtilitiesPage';

// Calculators
import { CalculatorsDirectoryPage } from './pages/calculators/CalculatorsDirectoryPage';
import { BMICalculatorPage } from './pages/calculators/BMICalculatorPage';
import { BMRCalculatorPage } from './pages/calculators/BMRCalculatorPage';
import { TDEECalculatorPage } from './pages/calculators/TDEECalculatorPage';
import { PercentageCalculatorPage } from './pages/calculators/PercentageCalculatorPage';
import { ScientificCalculatorPage } from './pages/calculators/ScientificCalculatorPage';
import { AverageCalculatorPage } from './pages/calculators/AverageCalculatorPage';
import { StatisticsCalculatorPage } from './pages/calculators/StatisticsCalculatorPage';
import { PhysicsCalculatorPage } from './pages/calculators/PhysicsCalculatorPage';
import { ChemistryCalculatorPage } from './pages/calculators/ChemistryCalculatorPage';
import { UnitConverterPage } from './pages/calculators/UnitConverterPage';

// PDF Tools
import { PdfDirectoryPage } from './pages/pdf/PdfDirectoryPage';
import { MergePdfPage } from './pages/pdf/MergePdfPage';
import { SplitPdfPage } from './pages/pdf/SplitPdfPage';
import { CompressPdfPage } from './pages/pdf/CompressPdfPage';
import { RotatePdfPage } from './pages/pdf/RotatePdfPage';
import { ImagesToPdfPage } from './pages/pdf/ImagesToPdfPage';
import { PdfToImagesPage } from './pages/pdf/PdfToImagesPage';
import { WatermarkPdfPage } from './pages/pdf/WatermarkPdfPage';
import { PageNumbersPdfPage } from './pages/pdf/PageNumbersPdfPage';

// Image Tools
import { ImagesDirectoryPage } from './pages/images/ImagesDirectoryPage';
import { ImageCompressorPage } from './pages/images/ImageCompressorPage';
import { ImageResizerPage } from './pages/images/ImageResizerPage';
import { ImageCropperPage } from './pages/images/ImageCropperPage';
import { ImageConverterPage } from './pages/images/ImageConverterPage';
import { ImageInfoPage } from './pages/images/ImageInfoPage';

// Resume Maker
import { ResumeMakerPage } from './pages/resume/ResumeMakerPage';

// New Feature Suites
import { DownloaderPage } from './pages/downloader/DownloaderPage';
import { TimeToolsPage } from './pages/time-tools/TimeToolsPage';
import { CalendarPage } from './pages/calendar/CalendarPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminAdsPage } from './pages/admin/AdminAdsPage';
import { AdminToolsPage } from './pages/admin/AdminToolsPage';
import { AdminAnalyticsPage } from './pages/admin/AdminAnalyticsPage';
import { AdminDownloadsPage } from './pages/admin/AdminDownloadsPage';
import { AdminAnnouncementsPage } from './pages/admin/AdminAnnouncementsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AppDataProvider>
            <BrowserRouter>
              <Routes>
                {/* User Mini App Routes */}
                <Route element={<UserLayout />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/video" element={<VideoToolsPage />} />
                  <Route path="/audio" element={<AudioToolsPage />} />
                  <Route path="/utilities" element={<OtherUtilitiesPage />} />
                  <Route path="/downloader" element={<DownloaderPage />} />
                  <Route path="/time-tools" element={<TimeToolsPage />} />
                  <Route path="/calendar" element={<CalendarPage />} />

                  {/* Resume Maker */}
                  <Route path="/resume" element={<ResumeMakerPage />} />

                  {/* Calculators */}
                  <Route path="/calculators" element={<CalculatorsDirectoryPage />} />
                  <Route path="/calculators/bmi" element={<BMICalculatorPage />} />
                  <Route path="/calculators/bmr" element={<BMRCalculatorPage />} />
                  <Route path="/calculators/tdee" element={<TDEECalculatorPage />} />
                  <Route path="/calculators/percentage" element={<PercentageCalculatorPage />} />
                  <Route path="/calculators/scientific" element={<ScientificCalculatorPage />} />
                  <Route path="/calculators/average" element={<AverageCalculatorPage />} />
                  <Route path="/calculators/statistics" element={<StatisticsCalculatorPage />} />
                  <Route path="/calculators/physics" element={<PhysicsCalculatorPage />} />
                  <Route path="/calculators/chemistry" element={<ChemistryCalculatorPage />} />
                  <Route path="/calculators/unit-converter" element={<UnitConverterPage />} />

                  {/* PDF Tools */}
                  <Route path="/pdf" element={<PdfDirectoryPage />} />
                  <Route path="/pdf/merge" element={<MergePdfPage />} />
                  <Route path="/pdf/split" element={<SplitPdfPage />} />
                  <Route path="/pdf/compress" element={<CompressPdfPage />} />
                  <Route path="/pdf/rotate" element={<RotatePdfPage />} />
                  <Route path="/pdf/images-to-pdf" element={<ImagesToPdfPage />} />
                  <Route path="/pdf/pdf-to-images" element={<PdfToImagesPage />} />
                  <Route path="/pdf/watermark" element={<WatermarkPdfPage />} />
                  <Route path="/pdf/page-numbers" element={<PageNumbersPdfPage />} />

                  {/* Image Tools */}
                  <Route path="/images" element={<ImagesDirectoryPage />} />
                  <Route path="/images/compress" element={<ImageCompressorPage />} />
                  <Route path="/images/resize" element={<ImageResizerPage />} />
                  <Route path="/images/crop" element={<ImageCropperPage />} />
                  <Route path="/images/jpg-to-png" element={<ImageConverterPage mode="jpg-to-png" />} />
                  <Route path="/images/png-to-jpg" element={<ImageConverterPage mode="png-to-jpg" />} />
                  <Route path="/images/webp" element={<ImageConverterPage mode="webp" />} />
                  <Route path="/images/info" element={<ImageInfoPage />} />
                </Route>

                {/* Admin Login */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Admin Dashboard Routes */}
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="ads" element={<AdminAdsPage />} />
                  <Route path="tools" element={<AdminToolsPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="downloads" element={<AdminDownloadsPage />} />
                  <Route path="announcements" element={<AdminAnnouncementsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AppDataProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
