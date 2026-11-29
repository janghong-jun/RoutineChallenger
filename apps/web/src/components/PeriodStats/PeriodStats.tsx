'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useAppSelector } from '@routine-challenger/store';
import {
  StatsPeriod,
  buildDailyActivitySeries,
  findEarliestRoutineDate,
  getStatsPeriodRange,
  summarizeActivityByMonth,
  summarizeActivityByMonthForYear,
  summarizeActivitySeries,
} from '@routine-challenger/core';
import type { DailyActivityCell } from '@routine-challenger/core';
import surfaceStyles from '@/styles/surface.module.scss';
import styles from './PeriodStats.module.scss';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

const PERIOD_OPTIONS: { id: StatsPeriod; label: string }[] = [
  { id: 'week', label: '주간' },
  { id: 'month', label: '월간' },
  { id: 'year', label: '연간' },
  { id: 'all', label: '전체' },
];

const DEFAULT_CHART_COLORS = {
  accent: '#0e9f6e',
  track: '#d5d9e0',
  surface: '#ffffff',
  text: '#101418',
  muted: '#6b7280',
};

const readCssVar = (name: string, fallback: string) => {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
};

const formatShortDate = (date: string) => {
  const [, month, day] = date.split('-');
  return month && day ? `${Number(month)}/${Number(day)}` : date;
};

const formatMonthLabel = (monthKey: string) => {
  const [year, month] = monthKey.split('-');
  return year && month ? `${year.slice(2)}.${Number(month)}` : monthKey;
};

interface ChartColors {
  accent: string;
  track: string;
  surface: string;
  text: string;
  muted: string;
}

const PERCENT_Y_AXIS = {
  type: 'value' as const,
  min: 0,
  max: 100,
  interval: 25,
};

type BarChartDensity = 'week' | 'month' | 'all';

function buildBarChartOption(
  labels: string[],
  values: number[],
  colors: ChartColors,
  density: BarChartDensity = 'all'
) {
  const compactLabels = density === 'all' && labels.length > 8;
  const labelInterval =
    density === 'month' ? 4 : density === 'all' && labels.length > 10 ? 'auto' : 0;
  const barMaxWidth = density === 'month' ? 10 : density === 'week' ? 22 : 16;

  return {
    grid: { top: 12, right: 6, bottom: compactLabels ? 44 : 30, left: 34 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: colors.surface,
      borderColor: colors.track,
      textStyle: { color: colors.text, fontSize: 12 },
      valueFormatter: (value: number) => `${value}%`,
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: colors.track } },
      axisLabel: {
        color: colors.muted,
        fontSize: 10,
        interval: labelInterval,
        rotate: compactLabels ? 40 : 0,
        hideOverlap: true,
        margin: 8,
      },
    },
    yAxis: {
      ...PERCENT_Y_AXIS,
      axisLabel: { color: colors.muted, fontSize: 11, formatter: '{value}%' },
      splitLine: { lineStyle: { color: colors.track, type: 'dashed' } },
    },
    series: [
      {
        type: 'bar',
        data: values,
        barMaxWidth,
        barCategoryGap: density === 'month' ? '48%' : '36%',
        itemStyle: {
          color: colors.accent,
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  };
}

function buildChartOption(
  period: StatsPeriod,
  cells: DailyActivityCell[],
  range: { start: string; end: string },
  colors: ChartColors
) {
  if (period === 'week' || period === 'month') {
    const labels = cells.map(cell => formatShortDate(cell.date));
    const values = cells.map(cell => (cell.rate >= 0 ? cell.rate : 0));
    return {
      option: buildBarChartOption(labels, values, colors, period),
      height: period === 'week' ? 188 : 220,
    };
  }

  if (period === 'year') {
    const monthly = summarizeActivityByMonthForYear(cells, Number(range.start.slice(0, 4)));
    return {
      option: {
        grid: { top: 20, right: 6, bottom: 26, left: 34 },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          backgroundColor: colors.surface,
          borderColor: colors.track,
          textStyle: { color: colors.text, fontSize: 12 },
          formatter: (params: { dataIndex: number }[]) => {
            const activity = monthly[params[0]?.dataIndex ?? -1];
            if (!activity) return '';

            const month = `${Number(activity.month.slice(5))}월`;
            if (activity.rate === null) {
              return `${month}<br/>예정 루틴 없음`;
            }

            return `${month}<br/>완료 ${activity.completed} / ${activity.scheduled}개<br/>달성률 ${activity.rate}%`;
          },
        },
        xAxis: {
          type: 'category',
          data: monthly.map(activity => `${Number(activity.month.slice(5))}월`),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: colors.track } },
          axisLabel: {
            color: colors.muted,
            fontSize: 10,
            interval: 0,
            hideOverlap: true,
            margin: 6,
          },
        },
        yAxis: {
          ...PERCENT_Y_AXIS,
          axisLabel: { color: colors.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { lineStyle: { color: colors.track, type: 'dashed' } },
        },
        series: [
          {
            name: '달성률',
            type: 'bar',
            data: monthly.map(activity => ({
              value: activity.rate ?? 0,
              itemStyle: {
                color: activity.rate === null ? colors.track : colors.accent,
                borderRadius: [4, 4, 0, 0],
              },
              label: {
                show: true,
                position: 'top',
                color: colors.muted,
                fontSize: 9,
                distance: 4,
                formatter: activity.rate === null ? '—' : `${activity.rate}%`,
              },
            })),
            barMaxWidth: 14,
            barCategoryGap: '40%',
          },
        ],
      },
      height: 228,
    };
  }

  const monthly = summarizeActivityByMonth(cells);
  const labels = monthly.map(item => formatMonthLabel(item.month));
  const values = monthly.map(item => item.rate);

  return {
    option: buildBarChartOption(labels, values, colors, 'all'),
    height: monthly.length > 8 ? 240 : 210,
  };
}

export const PeriodStats: React.FC = () => {
  const [period, setPeriod] = useState<StatsPeriod>('week');
  const { todayDate } = useAppSelector(state => state.date);
  const routines = useAppSelector(state => state.routine.routines);
  const recordsMap = useAppSelector(state => state.record.recordsMap);
  const expHistory = useAppSelector(state => state.user.expHistory);

  const [themeKey, setThemeKey] = useState(0);

  useEffect(() => {
    const observer = new MutationObserver(() => setThemeKey(key => key + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const { series, summary, range } = useMemo(() => {
    const records = Object.values(recordsMap);
    const earliest = findEarliestRoutineDate(routines);
    const nextRange = getStatsPeriodRange(period, todayDate, earliest);
    const cells = buildDailyActivitySeries(routines, records, expHistory, nextRange);
    return {
      series: cells,
      summary: summarizeActivitySeries(cells),
      range: nextRange,
    };
  }, [expHistory, period, recordsMap, routines, todayDate]);

  const chartConfig = useMemo(() => {
    void themeKey;
    const colors: ChartColors = {
      accent: readCssVar('--accent', DEFAULT_CHART_COLORS.accent),
      track: readCssVar('--border-medium', DEFAULT_CHART_COLORS.track),
      surface: readCssVar('--bg-surface', DEFAULT_CHART_COLORS.surface),
      text: readCssVar('--text-primary', DEFAULT_CHART_COLORS.text),
      muted: readCssVar('--text-muted', DEFAULT_CHART_COLORS.muted),
    };
    return buildChartOption(period, series, range, colors);
  }, [period, range, series, themeKey]);

  const chartDescription =
    period === 'year'
      ? `${range.start.slice(0, 4)}년 월별 루틴 달성률 막대 차트. 막대는 월별 완료 비율이며 예정 루틴이 없는 달은 대시로 표시합니다.`
      : period === 'all'
        ? '월별 루틴 달성률 막대 차트'
        : `${range.start}부터 ${range.end}까지 일별 달성률 막대 차트`;

  return (
    <section
      className={`${surfaceStyles.panel} ${styles.periodPanel}`}
      aria-labelledby="period-stats-title"
    >
      <div className={styles.headBlock}>
        <h2 id="period-stats-title" className={surfaceStyles.sectionTitle}>
          기간별 통계
        </h2>

        <div className={surfaceStyles.segmentGroup} role="tablist" aria-label="통계 기간 선택">
          {PERIOD_OPTIONS.map(option => (
            <button
              key={option.id}
              type="button"
              role="tab"
              className={`${surfaceStyles.segmentButton} ${
                period === option.id ? surfaceStyles.segmentActive : ''
              }`}
              aria-selected={period === option.id}
              onClick={() => setPeriod(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <dl className={styles.summaryGrid}>
        <div className={styles.metricCell}>
          <dt className={styles.metricLabel}>루틴 성공률</dt>
          <dd className={styles.metricValue}>{summary.successRate}%</dd>
        </div>
        <div className={styles.metricCell}>
          <dt className={styles.metricLabel}>완료 / 예정</dt>
          <dd className={styles.metricValue}>
            {summary.totalCompleted} / {summary.totalScheduled}
          </dd>
        </div>
        <div className={styles.metricCell}>
          <dt className={styles.metricLabel}>경험치 순변동</dt>
          <dd className={styles.metricValue}>
            {summary.expNet >= 0 ? '+' : ''}
            {summary.expNet} EXP
          </dd>
        </div>
        <div className={styles.metricCell}>
          <dt className={styles.metricLabel}>실천 일수</dt>
          <dd className={styles.metricValue}>{summary.activeDays}일</dd>
        </div>
      </dl>

      <div className={styles.chartBlock}>
        <div role="img" aria-label={chartDescription}>
          {period === 'year' || series.some(cell => cell.rate >= 0) ? (
            <ReactECharts
              key={`${period}-${range.start}-${range.end}-${themeKey}`}
              option={chartConfig.option}
              className={styles.chart}
              style={{ height: chartConfig.height, width: '100%' }}
              opts={{ renderer: 'svg' }}
            />
          ) : (
            <p className={styles.emptyChart}>이 기간에 예정된 루틴이 없습니다.</p>
          )}
        </div>
        {period === 'year' && (
          <p className={styles.chartNote} aria-hidden="true">
            막대는 월별 달성률입니다. 회색 막대와 —는 예정된 루틴이 없는 달을 뜻합니다.
          </p>
        )}
      </div>
    </section>
  );
};
