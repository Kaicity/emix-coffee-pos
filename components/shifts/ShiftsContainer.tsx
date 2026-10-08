'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WorkShift, Profile } from '@/types/database.types';
import WeeklyRosterTab from './WeeklyRosterTab';
import ShiftManagementTab from './ShiftManagementTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CalendarDays, Clock, Users, CalendarCheck } from 'lucide-react';
import { getShiftsAction } from '@/app/actions/shifts';

interface ShiftsContainerProps {
  initialShifts: WorkShift[];
  staffList: Profile[];
  canManage: boolean;
}

export default function ShiftsContainer({
  initialShifts,
  staffList,
  canManage,
}: ShiftsContainerProps) {
  const [shifts, setShifts] = useState<WorkShift[]>(initialShifts);
  const [activeTab, setActiveTab] = useState('roster');

  const handleRefreshShifts = async () => {
    const res = await getShiftsAction();
    if (res.success && res.data) {
      setShifts(res.data);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-amber-600 font-semibold mb-1">
            <Link href="/staff" className="hover:underline">
              Quản Lý Nhân Sự
            </Link>
            <span className="text-stone-400">/</span>
            <span className="text-stone-600">Ca Làm Việc & Phân Ca</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <Clock className="size-6 text-amber-600" />
            Quản Lý Ca Làm Việc & Lập Lịch
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Điều phối lịch làm việc hàng tuần và quản lý các ca trực tại quầy E-MIX Coffee.
          </p>
        </div>

        {/* Module Navigation Shortcuts */}
        <div className="flex items-center gap-2">
          <Link
            href="/staff"
            className="px-3 py-2 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/80 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Users className="size-3.5 text-stone-500" />
            <span>Danh Sách Nhân Viên</span>
          </Link>
          <Link
            href="/staff/attendance"
            className="px-3 py-2 rounded-xl bg-white hover:bg-stone-50 text-stone-700 border border-stone-200/80 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <CalendarCheck className="size-3.5 text-amber-600" />
            <span>Báo Cáo Chấm Công</span>
          </Link>
        </div>
      </div>

      {/* 2. Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-stone-200/70 p-1 border border-stone-300/50 rounded-xl">
          <TabsTrigger
            value="roster"
            className="data-[state=active]:bg-white data-[state=active]:text-amber-800 data-[state=active]:shadow-sm text-xs font-semibold gap-1.5 py-1.5 px-4 rounded-lg transition-all"
          >
            <CalendarDays className="size-3.5" />
            <span>Lịch Phân Ca Tuần</span>
          </TabsTrigger>
          <TabsTrigger
            value="shifts"
            className="data-[state=active]:bg-white data-[state=active]:text-amber-800 data-[state=active]:shadow-sm text-xs font-semibold gap-1.5 py-1.5 px-4 rounded-lg transition-all"
          >
            <Clock className="size-3.5" />
            <span>Danh Mục Ca ({shifts.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roster" className="mt-4 focus-visible:outline-none">
          <WeeklyRosterTab
            staffList={staffList}
            shifts={shifts}
            canManage={canManage}
          />
        </TabsContent>

        <TabsContent value="shifts" className="mt-4 focus-visible:outline-none">
          <ShiftManagementTab
            shifts={shifts}
            onRefresh={handleRefreshShifts}
            canManage={canManage}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
