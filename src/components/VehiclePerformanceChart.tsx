
import React, { useEffect, useRef } from 'react';
import type { Vehicle } from '../types';
import { useData } from '../hooks/useDataContext';

declare var Chart: any;

interface VehiclePerformanceChartProps {
  vehicle: Vehicle;
}

const VehiclePerformanceChart: React.FC<VehiclePerformanceChartProps> = ({ vehicle }) => {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);
  const { rentals } = useData();

  useEffect(() => {
    if (!chartRef.current || typeof Chart === 'undefined') return;

    // 1. Prepare data
    const labels: string[] = [];
    const revenueData: number[] = [];
    const costData: number[] = [];

    const now = new Date();
    
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    // FIX: Changed property access to service_history.
    let cumulativeCost = vehicle.service_history
      .filter(s => new Date(s.date) < twelveMonthsAgo)
      .reduce((sum, s) => sum + s.cost, 0);

    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthLabel = date.toLocaleString('cs-CZ', { month: 'short', year: '2-digit' });
      labels.push(monthLabel);
      
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      // Calculate revenue for the month
      const monthlyRevenue = rentals
        .filter(r => 
          r.vehicle_id === vehicle.id && 
          r.status === 'completed' && 
          // FIX: Changed property access to end_date.
          new Date(r.end_date) >= firstDay && 
          // FIX: Changed property access to end_date.
          new Date(r.end_date) <= lastDay
        )
        // FIX: Changed property access to total_price.
        .reduce((sum, r) => sum + r.total_price, 0);
      revenueData.push(monthlyRevenue);

      // Calculate cumulative cost up to this month
      // FIX: Changed property access to service_history.
      const monthlyCosts = vehicle.service_history
        .filter(s => {
          const serviceDate = new Date(s.date);
          return serviceDate.getFullYear() === date.getFullYear() && serviceDate.getMonth() === date.getMonth();
        })
        .reduce((sum, s) => sum + s.cost, 0);
      
      cumulativeCost += monthlyCosts;
      costData.push(cumulativeCost);
    }

    // 2. Destroy previous chart instance
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    // 3. Create new chart instance
    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    chartInstance.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            type: 'line',
            label: 'Kumulativní náklady na servis (Kč)',
            data: costData,
            borderColor: 'rgb(255, 159, 64)',
            backgroundColor: 'rgba(255, 159, 64, 0.1)',
            yAxisID: 'y1',
            tension: 0.2,
            fill: true,
          },
          {
            type: 'bar',
            label: 'Měsíční příjmy (Kč)',
            data: revenueData,
            backgroundColor: 'rgba(54, 162, 235, 0.7)',
            borderColor: 'rgb(54, 162, 235)',
            yAxisID: 'y',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
            },
            tooltip: {
                mode: 'index',
                intersect: false,
            },
        },
        scales: {
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            title: {
                display: true,
                text: 'Příjmy (Kč)'
            }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            grid: {
              drawOnChartArea: false,
            },
            title: {
                display: true,
                text: 'Náklady (Kč)'
            }
          },
        },
      },
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [vehicle, rentals]);

  return (
    <div className="relative h-72">
      <canvas ref={chartRef}></canvas>
    </div>
  );
};

export default VehiclePerformanceChart;
