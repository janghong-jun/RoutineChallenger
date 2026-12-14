'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  DayOfWeek,
  Routine,
  RoutineCategory,
  TargetType,
  RoutineFrequency,
  UserRoutineTemplate,
} from '@routine-challenger/types';
import { ROUTINE_TEMPLATES_DATA, RoutineTemplate } from '@routine-challenger/data';
import { useAppDispatch, addRoutine } from '@routine-challenger/store';
import { getStorageContainer } from '@routine-challenger/storage';
import {
  CategoryBadge,
  Icon,
  IconName,
  TARGET_TYPE_METADATA,
  TARGET_TYPE_OPTIONS,
  ROUTINE_ICON_PICKER_GROUPS,
  getRoutineIconPickerCategory,
  getRoutineIconPickerLabel,
  resolveRoutineIconName,
} from '@routine-challenger/ui';
import {
  buildTargetDaysForFrequency,
  validateRoutineDescription,
  validateRoutineTargetUnit,
  validateRoutineTitle,
} from '@routine-challenger/core';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { pushNativeBackHandler } from '@/lib/nativeBack';
import styles from './CreateRoutineModal.module.scss';

interface CreateRoutineModalProps {
  onClose: () => void;
  selectedDate: string;
}

type TemplateListItem = RoutineTemplate | UserRoutineTemplate;

const createRoutineId = () => `routine_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
const createUserTemplateId = () =>
  `user_tpl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

const isUserTemplate = (tpl: TemplateListItem): tpl is UserRoutineTemplate =>
  tpl.templateId.startsWith('user_tpl_');

const getCustomFormValidationError = (params: {
  title: string;
  description: string;
  iconName: IconName | null;
  category: RoutineCategory | '';
  targetType: TargetType | '';
  targetValue: string;
  targetUnit: string;
  frequencyType: RoutineFrequency | '';
  selectedDays: DayOfWeek[];
}): string | null => {
  const titleResult = validateRoutineTitle(params.title);
  if (!titleResult.ok) return titleResult.message;
  const descriptionResult = validateRoutineDescription(params.description);
  if (!descriptionResult.ok) return descriptionResult.message;
  if (!params.iconName) return '아이콘을 선택해 주세요.';
  if (!params.category) return '카테고리를 선택해 주세요.';
  if (!params.targetType) return '목표 형태를 선택해 주세요.';
  const value = Number(params.targetValue);
  if (!params.targetValue.trim() || Number.isNaN(value) || value < 1) {
    return '목표 수치를 1 이상 입력해 주세요.';
  }
  const unitResult = validateRoutineTargetUnit(params.targetUnit);
  if (!unitResult.ok) return unitResult.message;
  if (!params.frequencyType) return '반복 일정을 선택해 주세요.';
  if (params.frequencyType === 'WEEKLY_DAYS' && params.selectedDays.length === 0) {
    return '실천 요일을 하나 이상 선택해 주세요.';
  }
  return null;
};

export const CreateRoutineModal: React.FC<CreateRoutineModalProps> = ({
  onClose,
  selectedDate,
}) => {
  const dispatch = useAppDispatch();
  const dialogRef = useRef<HTMLDivElement>(null);
  const templatesTabRef = useRef<HTMLButtonElement>(null);
  const customTabRef = useRef<HTMLButtonElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const templatesPanelRef = useRef<HTMLDivElement>(null);
  const formId = useId();
  const templatesTabId = `${formId}-tab-templates`;
  const customTabId = `${formId}-tab-custom`;
  const templatesPanelId = `${formId}-panel-templates`;
  const customPanelId = `${formId}-panel-custom`;
  const [activeTab, setActiveTab] = useState<'templates' | 'custom'>('templates');
  const [userTemplates, setUserTemplates] = useState<UserRoutineTemplate[]>([]);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<RoutineCategory | ''>('');
  const [iconName, setIconName] = useState<IconName | null>(null);
  const [targetType, setTargetType] = useState<TargetType | ''>('');
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState('');
  const [frequencyType, setFrequencyType] = useState<RoutineFrequency | ''>('');
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>([]);

  useModalAccessibility(true, dialogRef, onClose, { initialFocusRef: templatesTabRef });

  const refreshUserTemplates = useCallback(async () => {
    const storage = getStorageContainer();
    const items = await storage.userRoutineTemplates.getAll();
    setUserTemplates(items);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const storage = getStorageContainer();

    void storage.userRoutineTemplates.getAll().then(items => {
      if (!cancelled) setUserTemplates(items);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const moveFocus = () => {
      if (activeTab === 'custom') {
        titleInputRef.current?.focus();
        return;
      }
      templatesTabRef.current?.focus();
    };
    window.requestAnimationFrame(moveFocus);
  }, [activeTab, editingTemplateId]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('');
    setIconName(null);
    setTargetType('');
    setTargetValue('');
    setTargetUnit('');
    setFrequencyType('');
    setSelectedDays([]);
    setEditingTemplateId(null);
  };

  useEffect(() => {
    if (!editingTemplateId) return;

    return pushNativeBackHandler(() => {
      resetForm();
      setActiveTab('templates');
      return true;
    });
  }, [editingTemplateId]);

  const applyTemplateToForm = (tpl: UserRoutineTemplate) => {
    setTitle(tpl.title);
    setDescription(tpl.description ?? '');
    setCategory(tpl.category);
    setIconName(resolveRoutineIconName(tpl.iconName, tpl.category) as IconName);
    setTargetType(tpl.targetType);
    setTargetValue(String(tpl.targetValue));
    setTargetUnit(tpl.targetUnit || TARGET_TYPE_METADATA[tpl.targetType].defaultUnit);
    setFrequencyType(tpl.frequencyType);
    setSelectedDays(
      tpl.frequencyType === 'WEEKLY_DAYS' && tpl.targetDaysOfWeek.length
        ? [...tpl.targetDaysOfWeek]
        : []
    );
  };

  const handleTabChange = (tab: 'templates' | 'custom') => {
    resetForm();
    setActiveTab(tab);
  };

  const handleTabListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const order: Array<'templates' | 'custom'> = ['templates', 'custom'];
    const currentIndex = order.indexOf(activeTab);

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = order[(currentIndex + 1) % order.length];
      handleTabChange(next);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const next = order[(currentIndex - 1 + order.length) % order.length];
      handleTabChange(next);
    } else if (event.key === 'Home') {
      event.preventDefault();
      handleTabChange('templates');
    } else if (event.key === 'End') {
      event.preventDefault();
      handleTabChange('custom');
    }
  };

  const openEditUserTemplate = (tpl: UserRoutineTemplate) => {
    setEditingTemplateId(tpl.templateId);
    applyTemplateToForm(tpl);
    setActiveTab('custom');
  };

  const handleDayToggle = (day: DayOfWeek) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day].sort());
    }
  };

  const buildDaysOfWeek = () =>
    frequencyType ? buildTargetDaysForFrequency(frequencyType, selectedDays) : ([] as DayOfWeek[]);

  const buildRoutineFromTemplateFields = (
    tpl: TemplateListItem
  ): Omit<Routine, 'id' | 'createdAt' | 'updatedAt' | 'startDate'> => ({
    title: tpl.title,
    description: tpl.description,
    iconName: tpl.iconName,
    category: tpl.category,
    difficultyLevel: 1,
    targetType: tpl.targetType,
    targetValue: tpl.targetValue,
    targetUnit: tpl.targetUnit || TARGET_TYPE_METADATA[tpl.targetType].defaultUnit,
    frequencyType: tpl.frequencyType,
    targetDaysOfWeek: tpl.targetDaysOfWeek?.length ? tpl.targetDaysOfWeek : [0, 1, 2, 3, 4, 5, 6],
    status: 'ACTIVE',
  });

  const handleAddFromTemplate = async (tpl: TemplateListItem) => {
    const storage = getStorageContainer();
    const now = new Date().toISOString();

    const newRoutine: Routine = {
      id: createRoutineId(),
      ...buildRoutineFromTemplateFields(tpl),
      startDate: selectedDate,
      createdAt: now,
      updatedAt: now,
    };

    await storage.routines.create(newRoutine);
    dispatch(addRoutine(newRoutine));
    onClose();
  };

  const buildUserTemplateFromForm = (
    existing?: Pick<UserRoutineTemplate, 'templateId' | 'createdAt'>
  ): UserRoutineTemplate | null => {
    const validationError = getCustomFormValidationError({
      title,
      description,
      iconName,
      category,
      targetType,
      targetValue,
      targetUnit,
      frequencyType,
      selectedDays,
    });
    if (validationError) return null;

    const now = new Date().toISOString();
    const parsedCategory = category as RoutineCategory;
    const parsedTargetType = targetType as TargetType;
    const parsedFrequency = frequencyType as RoutineFrequency;

    return {
      templateId: existing?.templateId ?? createUserTemplateId(),
      title: title.trim(),
      description: description.trim() || undefined,
      iconName: iconName!,
      category: parsedCategory,
      difficultyLevel: 1,
      targetType: parsedTargetType,
      targetValue: Number(targetValue),
      targetUnit: targetUnit.trim() || TARGET_TYPE_METADATA[parsedTargetType].defaultUnit,
      frequencyType: parsedFrequency,
      targetDaysOfWeek: buildDaysOfWeek(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
  };

  const handleDeleteUserTemplate = async (templateId: string, templateTitle: string) => {
    if (!window.confirm(`'${templateTitle}' 템플릿을 삭제할까요?`)) return;
    const storage = getStorageContainer();
    await storage.userRoutineTemplates.delete(templateId);
    if (editingTemplateId === templateId) {
      resetForm();
      setActiveTab('templates');
    }
    await refreshUserTemplates();
  };

  const handleUpdateUserTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplateId) return;

    const existing = userTemplates.find(t => t.templateId === editingTemplateId);
    if (!existing) return;

    const validationError = getCustomFormValidationError({
      title,
      description,
      iconName,
      category,
      targetType,
      targetValue,
      targetUnit,
      frequencyType,
      selectedDays,
    });
    if (validationError) {
      window.alert(validationError);
      return;
    }

    const payload = buildUserTemplateFromForm(existing);
    if (!payload) return;

    const storage = getStorageContainer();
    await storage.userRoutineTemplates.update(payload);
    await refreshUserTemplates();
    resetForm();
    setActiveTab('templates');
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = getCustomFormValidationError({
      title,
      description,
      iconName,
      category,
      targetType,
      targetValue,
      targetUnit,
      frequencyType,
      selectedDays,
    });
    if (validationError) {
      window.alert(validationError);
      return;
    }

    const parsedCategory = category as RoutineCategory;
    const parsedTargetType = targetType as TargetType;
    const parsedFrequency = frequencyType as RoutineFrequency;

    const storage = getStorageContainer();
    const now = new Date().toISOString();

    const newRoutine: Routine = {
      id: createRoutineId(),
      title: title.trim(),
      description: description.trim() || undefined,
      iconName: iconName!,
      category: parsedCategory,
      difficultyLevel: 1,
      targetType: parsedTargetType,
      targetValue: Number(targetValue),
      targetUnit: targetUnit.trim() || TARGET_TYPE_METADATA[parsedTargetType].defaultUnit,
      frequencyType: parsedFrequency,
      targetDaysOfWeek: buildDaysOfWeek(),
      startDate: selectedDate,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    await storage.routines.create(newRoutine);
    dispatch(addRoutine(newRoutine));

    const templatePayload = buildUserTemplateFromForm();
    if (templatePayload) {
      await storage.userRoutineTemplates.create(templatePayload);
      await refreshUserTemplates();
    }

    onClose();
  };

  const dayLabels: { label: string; value: DayOfWeek }[] = [
    { label: '월', value: 1 },
    { label: '화', value: 2 },
    { label: '수', value: 3 },
    { label: '목', value: 4 },
    { label: '금', value: 5 },
    { label: '토', value: 6 },
    { label: '일', value: 0 },
  ];

  const renderTemplateRow = (tpl: TemplateListItem) => {
    const icon = resolveRoutineIconName(
      tpl.iconName,
      tpl.category,
      isUserTemplate(tpl) ? undefined : tpl.templateId
    );

    return (
      <li key={tpl.templateId} className={styles.templateCard}>
        <span className={styles.tplIcon} data-category={tpl.category}>
          <Icon name={icon} size={20} />
        </span>
        <div className={styles.tplInfo}>
          <span className={styles.tplTitle}>{tpl.title}</span>
          {tpl.description && <span className={styles.tplDesc}>{tpl.description}</span>}
          <span className={styles.tplCategory}>
            <CategoryBadge category={tpl.category} showIcon={false} />
          </span>
        </div>
        <div className={styles.tplActions}>
          {isUserTemplate(tpl) && (
            <>
              <button
                type="button"
                className={styles.tplEditBtn}
                onClick={() => openEditUserTemplate(tpl)}
                aria-label={`${tpl.title} 템플릿 수정`}
              >
                <Icon name="pen" size={16} />
              </button>
              <button
                type="button"
                className={styles.tplDeleteBtn}
                onClick={() => handleDeleteUserTemplate(tpl.templateId, tpl.title)}
                aria-label={`${tpl.title} 템플릿 삭제`}
              >
                <Icon name="trash" size={16} />
              </button>
            </>
          )}
          <button
            type="button"
            className={styles.tplAddBtn}
            onClick={() => handleAddFromTemplate(tpl)}
            aria-label={`${tpl.title} 추가하기`}
          >
            추가
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        ref={dialogRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${formId}-heading`}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 id={`${formId}-heading`} className={styles.title}>
            {editingTemplateId ? '내 템플릿 수정' : '새 루틴 추가'}
          </h2>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="닫기">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div
          className={styles.tabNav}
          role="tablist"
          aria-label="루틴 추가 방식"
          onKeyDown={handleTabListKeyDown}
        >
          <button
            ref={templatesTabRef}
            type="button"
            id={templatesTabId}
            className={`${styles.tabItem} ${activeTab === 'templates' ? styles.active : ''}`}
            role="tab"
            aria-selected={activeTab === 'templates'}
            aria-controls={templatesPanelId}
            tabIndex={activeTab === 'templates' ? 0 : -1}
            onClick={() => handleTabChange('templates')}
          >
            템플릿 선택
          </button>
          <button
            ref={customTabRef}
            type="button"
            id={customTabId}
            className={`${styles.tabItem} ${activeTab === 'custom' ? styles.active : ''}`}
            role="tab"
            aria-selected={activeTab === 'custom'}
            aria-controls={customPanelId}
            tabIndex={activeTab === 'custom' ? 0 : -1}
            onClick={() => handleTabChange('custom')}
          >
            직접 만들기
          </button>
        </div>

        <div className={styles.body}>
          {activeTab === 'templates' ? (
            <div
              ref={templatesPanelRef}
              id={templatesPanelId}
              role="tabpanel"
              aria-labelledby={templatesTabId}
              tabIndex={-1}
            >
              <section
                className={styles.templateSection}
                aria-labelledby={`${formId}-my-templates`}
              >
                <h3 id={`${formId}-my-templates`} className={styles.templateSectionTitle}>
                  내 템플릿
                </h3>
                <ul className={styles.templateList}>
                  {userTemplates.length > 0 ? (
                    userTemplates.map(renderTemplateRow)
                  ) : (
                    <li className={styles.templateEmptyStateInline}>
                      직접 만들기에서 등록한 루틴이 여기에 저장됩니다.
                    </li>
                  )}
                </ul>
              </section>
              <section
                className={styles.templateSection}
                aria-labelledby={`${formId}-builtin-templates`}
              >
                <h3 id={`${formId}-builtin-templates`} className={styles.templateSectionTitle}>
                  추천 템플릿
                </h3>
                <ul className={styles.templateList}>
                  {ROUTINE_TEMPLATES_DATA.map(renderTemplateRow)}
                </ul>
              </section>
            </div>
          ) : (
            <div id={customPanelId} role="tabpanel" aria-labelledby={customTabId} tabIndex={-1}>
              <form
                id="custom-routine-form"
                className={styles.form}
                onSubmit={editingTemplateId ? handleUpdateUserTemplate : handleCreateCustom}
              >
                <div className={styles.formGroup}>
                  <label htmlFor={`${formId}-title`}>루틴 이름</label>
                  <input
                    ref={titleInputRef}
                    id={`${formId}-title`}
                    type="text"
                    placeholder="예: 하루 30분 기술 독서"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor={`${formId}-desc`}>설명 (선택)</label>
                  <input
                    id={`${formId}-desc`}
                    type="text"
                    placeholder="예: 꾸준한 개발 역량 강화를 위한 독서"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <span id={`${formId}-icon-label`} className={styles.groupLabel}>
                    아이콘
                  </span>
                  <div
                    className={styles.iconPicker}
                    role="radiogroup"
                    aria-labelledby={`${formId}-icon-label`}
                  >
                    {ROUTINE_ICON_PICKER_GROUPS.map(group => (
                      <section
                        key={group.category}
                        className={styles.iconPickerGroup}
                        data-category={group.category}
                        aria-label="아이콘"
                      >
                        <div className={styles.iconPickerGrid}>
                          {group.icons.map(option => (
                            <button
                              key={option}
                              type="button"
                              className={`${styles.iconOption} ${
                                iconName === option ? styles.iconOptionSelected : ''
                              }`}
                              data-category={getRoutineIconPickerCategory(option)}
                              role="radio"
                              aria-checked={iconName === option}
                              onClick={() => setIconName(option)}
                            >
                              <Icon name={option} size={18} />
                              <span className={styles.iconOptionLabel}>
                                {getRoutineIconPickerLabel(option)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>

                <div className={styles.row}>
                  <div className={styles.formGroup}>
                    <label htmlFor={`${formId}-category`}>카테고리</label>
                    <select
                      id={`${formId}-category`}
                      value={category}
                      onChange={e => setCategory(e.target.value as RoutineCategory | '')}
                      required
                    >
                      <option value="">선택</option>
                      <option value="EXERCISE">운동</option>
                      <option value="LEARNING">학습</option>
                      <option value="SELF_CARE">자기관리</option>
                      <option value="HABIT">생활습관</option>
                    </select>
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor={`${formId}-type`}>목표 형태</label>
                    <select
                      id={`${formId}-type`}
                      value={targetType}
                      onChange={e => setTargetType(e.target.value as TargetType | '')}
                      required
                    >
                      <option value="">선택</option>
                      {TARGET_TYPE_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className={styles.row}>
                  <div className={styles.formGroup}>
                    <label htmlFor={`${formId}-value`}>목표 수치</label>
                    <input
                      id={`${formId}-value`}
                      type="number"
                      min="1"
                      value={targetValue}
                      onChange={e => setTargetValue(e.target.value)}
                      placeholder="예: 30"
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor={`${formId}-unit`}>단위</label>
                    <input
                      id={`${formId}-unit`}
                      type="text"
                      value={targetUnit}
                      onChange={e => setTargetUnit(e.target.value)}
                      placeholder={
                        targetType ? TARGET_TYPE_METADATA[targetType].unitPlaceholder : '예: 분, 회'
                      }
                      required
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor={`${formId}-frequency`}>반복 일정</label>
                  <select
                    id={`${formId}-frequency`}
                    value={frequencyType}
                    onChange={e => {
                      const next = e.target.value as RoutineFrequency | '';
                      setFrequencyType(next);
                      if (next !== 'WEEKLY_DAYS') {
                        setSelectedDays([]);
                      }
                    }}
                    required
                  >
                    <option value="">선택</option>
                    <option value="DAILY">매일 반복</option>
                    <option value="WEEKDAYS">평일 반복</option>
                    <option value="WEEKENDS">주말 반복</option>
                    <option value="WEEKLY_DAYS">특정 요일 반복</option>
                  </select>
                </div>

                {frequencyType === 'WEEKLY_DAYS' && (
                  <div className={styles.formGroup} role="group" aria-labelledby={`${formId}-days`}>
                    <span id={`${formId}-days`} className={styles.groupLabel}>
                      실천 요일 선택
                    </span>
                    <div className={styles.daysSelector}>
                      {dayLabels.map(d => (
                        <button
                          type="button"
                          key={d.value}
                          className={`${styles.dayBtn} ${
                            selectedDays.includes(d.value) ? styles.selected : ''
                          }`}
                          aria-pressed={selectedDays.includes(d.value)}
                          onClick={() => handleDayToggle(d.value)}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        {activeTab === 'custom' && (
          <div className={styles.footer}>
            {editingTemplateId && (
              <button
                type="button"
                className={styles.backToListBtn}
                onClick={() => {
                  resetForm();
                  setActiveTab('templates');
                }}
              >
                목록으로
              </button>
            )}
            <button type="submit" form="custom-routine-form" className={styles.submitBtn}>
              {editingTemplateId ? '템플릿 수정 저장' : '루틴 생성하기'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
