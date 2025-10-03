
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchAppointments, subscribeToAppointmentChanges, unsubscribeFromChanges } from './services/supabaseService';
import { generateStatusFacts, generateAppointmentTypeFacts } from './services/factService';
import PieChartCard from './components/PieChartCard';
import FactCard from './components/FactCard';
import LoadingSpinner from './components/LoadingSpinner';
import { Appointment, ChartDataPoint } from './types';

const App: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [statusFacts, setStatusFacts] = useState<string[]>([]);
  const [appointmentTypeFacts, setAppointmentTypeFacts] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isInitialLoad = false) => {
    if (isInitialLoad) {
      setLoading(true);
    }
    try {
      setError(null);
      
      const appointmentData = await fetchAppointments();
      setAppointments(appointmentData);

      setStatusFacts(generateStatusFacts(appointmentData));
      setAppointmentTypeFacts(generateAppointmentTypeFacts(appointmentData));

    } catch (err) {
      if (err instanceof Error) {
          setError(`Failed to load data: ${err.message}`);
      } else {
          setError("An unknown error occurred.");
      }
      setStatusFacts([]);
      setAppointmentTypeFacts([]);
    } finally {
      if (isInitialLoad) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadData(true); // Initial data load

    // Subscribe to changes
    const channel = subscribeToAppointmentChanges(() => {
      loadData(false); // Re-fetch data on change
    });

    // Unsubscribe on component unmount
    return () => {
      unsubscribeFromChanges(channel);
    };
  }, [loadData]);

  const processChartData = <T extends keyof Appointment,>(data: Appointment[], key: T): ChartDataPoint[] => {
    const counts = data.reduce((acc, item) => {
      const value = String(item[key]);
      if (value) { // Ensure we don't count null/undefined values
        acc[value] = (acc[value] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };
  
  const statusChartData = useMemo(() => processChartData(appointments, 'Status'), [appointments]);
  const apptTypeChartData = useMemo(() => processChartData(appointments, 'Appt_type'), [appointments]);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-twitch-dark text-white p-4 sm:p-6 lg:p-8 animate-fade-in">
      <div className="container mx-auto">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-4">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-twitch-purple to-pink-500">
              Appointment Data Dashboard
            </h1>
            <div className="flex items-center gap-2 bg-green-900/50 text-green-300 px-3 py-1 rounded-full text-sm font-semibold">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              Live
            </div>
          </div>
          <p className="text-slate-400 mt-2">Visualizing Supabase Data Insights in Real-Time</p>
        </header>

        {error ? (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg text-center">
            <strong className="font-bold">Error:</strong>
            <span className="block sm:inline ml-2">{error}</span>
          </div>
        ) : (
          <>
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
              <PieChartCard title="Appointments by Status" data={statusChartData} />
              <PieChartCard title="Appointments by Type" data={apptTypeChartData} />
            </section>

            <section className="mt-12">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
                <div>
                  <h2 className="text-2xl font-bold text-center mb-6 text-slate-200">
                    Key Status Facts
                  </h2>
                  {appointments.length > 0 && statusFacts.length > 0 ? (
                    <div className="flex flex-col gap-4">
                      {statusFacts.map((fact, index) => (
                        <FactCard key={`status-${index}`} fact={fact} index={index} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-center">No status data to generate facts.</p>
                  )}
                </div>
                 <div>
                  <h2 className="text-2xl font-bold text-center mb-6 text-slate-200">
                    Key Appointment Type Facts
                  </h2>
                  {appointments.length > 0 && appointmentTypeFacts.length > 0 ? (
                    <div className="flex flex-col gap-4">
                      {appointmentTypeFacts.map((fact, index) => (
                        <FactCard key={`type-${index}`} fact={fact} index={index} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-center">No appointment type data to generate facts.</p>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default App;
