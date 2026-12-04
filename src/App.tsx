import { AuthProvider } from '@/contexts/AuthContext';
import { LocationProvider } from '@/contexts/LocationContext';
import { AppRouter } from '@/routes/AppRouter';

export function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <AppRouter />
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
