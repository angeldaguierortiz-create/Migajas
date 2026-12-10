import React, { useCallback, useEffect, useState } from 'react';
import { CashbookScreen, RecordCashDialog } from './components/CashbookScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeKitchenScreen } from './components/HomeKitchenScreen';
import {
  AccountDialog,
  BcvRateEditDialog,
  MigajaBottomBarWithFab,
  MigajaTopBar,
  QuickActionBottomSheet,
} from './components/MigajaChrome';
import { OfflineIndicator } from './components/MigajaPrimitives';
import { OnboardingScreen } from './components/OnboardingScreen';
import {
  AdjustStockDialog,
  PantryScreen,
  RestockIngredientDialog,
} from './components/PantryScreen';
import {
  NewIngredientQuickDialog,
  RecipeEditorScreen,
  RecipeScalerScreen,
  RecipesListScreen,
} from './components/RecipesScreens';
import { MigajaProvider, useMigaja } from './context/MigajaContext';
import { CurrencyFormatter } from './domain/currencyFormatter';
import { Ingredient, MigajaTab } from './types/migaja';

function MigajaAppRoot() {
  const {
    uiState,
    user,
    isCloudMode,
    isFirebaseAvailable,
    authError,
    isSigningIn,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
    updateBcvRateManual,
    syncOfficialBcvRate,
    clearBcvSyncError,
    completeOnboarding,
    dismissBackupBanner,
    createIngredient,
    restockIngredient,
    adjustIngredientStock,
    archiveIngredient,
    deleteIngredient,
    saveRecipe,
    updateRecipePricing,
    bakeBatch,
    recordCashEntry,
    deleteCashEntry,
    generateBackupText,
  } = useMigaja();

  const [currentTab, setCurrentTab] = useState<MigajaTab>(MigajaTab.HOME);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [isCreatingRecipe, setIsCreatingRecipe] = useState(false);

  const [showBcvDialog, setShowBcvDialog] = useState(false);
  const [showAccountDialog, setShowAccountDialog] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [recipePickerMode, setRecipePickerMode] = useState<
    'BAKE' | 'QUOTE' | null
  >(null);
  const [restockTarget, setRestockTarget] = useState<Ingredient | null>(null);
  const [showRestockAny, setShowRestockAny] = useState(false);
  const [showQuickCreateIngredient, setShowQuickCreateIngredient] =
    useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Ingredient | null>(null);
  const [cashDialogInitialSale, setCashDialogInitialSale] = useState<
    boolean | null
  >(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const downloadBackupTxt = useCallback(
    (text: string) => {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `respaldo-migaja-${new Date().toISOString().slice(0, 10)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Respaldo descargado en .txt');
    },
    [showToast]
  );

  const handleShareBackup = useCallback(async () => {
    const backupText = generateBackupText();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Respaldo Migaja',
          text: backupText,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(backupText);
        showToast('Respaldo copiado al portapapeles');
        return;
      } catch {
        // Fallback to .txt download
      }
    }
    downloadBackupTxt(backupText);
  }, [downloadBackupTxt, generateBackupText, showToast]);

  if (!uiState.isReady) {
    return (
      <div className="min-h-screen bg-[#FBF8F3] flex items-center justify-center">
        <img
          src="/assets/aistudio/migaja_ico__1__45850884.png"
          alt="Cargando Migaja"
          className="w-[84px] h-[84px] object-contain animate-pulse"
        />
      </div>
    );
  }

  if (!uiState.prefs.onboardingCompleted) {
    return (
      <OnboardingScreen
        onFinish={() => {
          void completeOnboarding();
        }}
      />
    );
  }

  const isInSubView =
    isCreatingRecipe || editingRecipeId !== null || selectedRecipeId !== null;
  const existingEditingRecipe = editingRecipeId
    ? uiState.rawRecipes.find((r) => r.recipe.id === editingRecipeId) ?? null
    : null;
  const selectedRecipe = selectedRecipeId
    ? uiState.rawRecipes.find((r) => r.recipe.id === selectedRecipeId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#FBF8F3] flex justify-center">
      <OfflineIndicator />

      <div className="w-full max-w-[560px] min-h-screen flex flex-col bg-[#FBF8F3] relative">
        <MigajaTopBar
          bcvRate={uiState.prefs.bcvRate}
          isSyncingBcv={uiState.isSyncingBcv}
          isManualOverride={uiState.prefs.isManualRateOverride}
          user={user}
          isCloudMode={isCloudMode}
          onEditBcvClick={() => {
            clearBcvSyncError();
            setShowBcvDialog(true);
          }}
          onOpenAccountClick={() => {
            clearAuthError();
            setShowAccountDialog(true);
          }}
        />

        <main className="flex-1">
          {isCreatingRecipe || editingRecipeId !== null ? (
            <RecipeEditorScreen
              existingRecipe={existingEditingRecipe}
              allIngredients={uiState.ingredients}
              onBack={() => {
                setIsCreatingRecipe(false);
                setEditingRecipeId(null);
              }}
              onCreateIngredientOnFly={async (params) => {
                const id = await createIngredient({
                  ...params,
                  recordCash: false,
                });
                return id;
              }}
              onSaveRecipe={async (params) => {
                const savedId = await saveRecipe(params);
                setIsCreatingRecipe(false);
                setEditingRecipeId(null);
                setCurrentTab(MigajaTab.RECIPES);
                setSelectedRecipeId(savedId);
                showToast('Receta guardada');
              }}
            />
          ) : selectedRecipe ? (
            <RecipeScalerScreen
              recipeWithIngredients={selectedRecipe}
              bcvRate={uiState.prefs.bcvRate}
              onBack={() => setSelectedRecipeId(null)}
              onEditRecipe={(id) => setEditingRecipeId(id)}
              onUpdatePricing={(laborPct, marginPct) => {
                void updateRecipePricing(
                  selectedRecipe.recipe.id,
                  laborPct,
                  marginPct
                );
              }}
              onBakeBatch={async (
                targetUnits,
                laborPct,
                targetPortionWeightGrams
              ) => {
                await bakeBatch(
                  selectedRecipe.recipe.id,
                  targetUnits,
                  laborPct,
                  targetPortionWeightGrams
                );
                showToast('¡Tanda horneada! Stock e historial actualizados');
              }}
              onNotify={(msg) => showToast(msg)}
            />
          ) : currentTab === MigajaTab.HOME ? (
            <HomeKitchenScreen
              uiState={uiState}
              isCloudMode={isCloudMode}
              isFirebaseAvailable={isFirebaseAvailable}
              onOpenRecipe={(id) => {
                setCurrentTab(MigajaTab.RECIPES);
                setSelectedRecipeId(id);
              }}
              onGoToRecipes={() => setCurrentTab(MigajaTab.RECIPES)}
              onGoToPantry={() => setCurrentTab(MigajaTab.PANTRY)}
              onCreateRecipe={() => {
                setCurrentTab(MigajaTab.RECIPES);
                setIsCreatingRecipe(true);
              }}
              onRestockIngredient={(ing) => setRestockTarget(ing)}
              onShareBackup={() => void handleShareBackup()}
              onDownloadBackup={() => downloadBackupTxt(generateBackupText())}
              onDismissBackupBanner={() => void dismissBackupBanner()}
              onSignInGoogle={() => void signInWithGoogle()}
            />
          ) : currentTab === MigajaTab.RECIPES ? (
            <RecipesListScreen
              uiState={uiState}
              onOpenRecipe={(id) => setSelectedRecipeId(id)}
              onCreateRecipe={() => setIsCreatingRecipe(true)}
              onGoToPantry={() => setCurrentTab(MigajaTab.PANTRY)}
            />
          ) : currentTab === MigajaTab.PANTRY ? (
            <PantryScreen
              uiState={uiState}
              onCreateIngredient={async (params) => {
                await createIngredient(params);
                showToast('Insumo agregado al almacén');
              }}
              onRestockIngredient={(ing) => setRestockTarget(ing)}
              onAdjustIngredient={(ing) => setAdjustTarget(ing)}
              onArchiveIngredient={async (ingredientId, isArchived) => {
                await archiveIngredient(ingredientId, isArchived);
                showToast(
                  isArchived
                    ? 'Insumo archivado'
                    : 'Insumo restaurado al almacén'
                );
              }}
              onDeleteIngredient={async (ingredientId) => {
                const deleted = await deleteIngredient(ingredientId);
                if (deleted) {
                  showToast('Insumo eliminado del almacén');
                }
              }}
            />
          ) : (
            <CashbookScreen
              uiState={uiState}
              onOpenRecordSale={() => setCashDialogInitialSale(true)}
              onOpenRecordExpense={() => setCashDialogInitialSale(false)}
              onDeleteEntry={async (id) => {
                await deleteCashEntry(id);
                showToast('Movimiento eliminado');
              }}
            />
          )}
        </main>

        {!isInSubView && (
          <MigajaBottomBarWithFab
            currentTab={currentTab}
            onTabSelected={(tab) => {
              setCurrentTab(tab);
              setSelectedRecipeId(null);
              setEditingRecipeId(null);
              setIsCreatingRecipe(false);
            }}
            onCenterFabClick={() => setShowQuickActions(true)}
          />
        )}

        {/* Toast / Snackbar */}
        {toastMsg && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] rounded-2xl bg-[#4A2511] text-white px-4 py-2.5 text-sm font-medium shadow-lg text-center">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Dialogs & Sheets */}
      <BcvRateEditDialog
        open={showBcvDialog}
        currentRate={uiState.prefs.bcvRate}
        isManualOverride={uiState.prefs.isManualRateOverride}
        lastSyncTimestamp={uiState.prefs.lastBcvSyncTimestamp}
        isSyncing={uiState.isSyncingBcv}
        syncError={uiState.bcvSyncError}
        onSyncOfficial={async () => {
          const result = await syncOfficialBcvRate(true);
          if (result && result.ok) {
            setShowBcvDialog(false);
            showToast(
              `Tasa BCV oficial: ${CurrencyFormatter.formatBcvRate(result.rate)}`
            );
          }
        }}
        onDismiss={() => setShowBcvDialog(false)}
        onConfirmManual={async (newRate) => {
          await updateBcvRateManual(newRate);
          setShowBcvDialog(false);
          showToast('Tasa manual guardada');
        }}
      />

      <AccountDialog
        open={showAccountDialog}
        onDismiss={() => setShowAccountDialog(false)}
        user={user}
        isCloudMode={isCloudMode}
        isFirebaseAvailable={isFirebaseAvailable}
        isSigningIn={isSigningIn}
        authError={authError}
        onSignInGoogle={() => void signInWithGoogle()}
        onSignOut={async () => {
          await signOutUser();
          setShowAccountDialog(false);
          showToast('Sesión cerrada · Modo local activo');
        }}
      />

      <QuickActionBottomSheet
        open={showQuickActions}
        onDismiss={() => setShowQuickActions(false)}
        onQuoteOrder={() => {
          setRecipePickerMode('QUOTE');
        }}
        onBakeBatch={() => {
          if (uiState.rawRecipes.length === 0) {
            setCurrentTab(MigajaTab.RECIPES);
            setIsCreatingRecipe(true);
          } else if (uiState.rawRecipes.length === 1) {
            setCurrentTab(MigajaTab.RECIPES);
            setSelectedRecipeId(uiState.rawRecipes[0].recipe.id);
          } else {
            setRecipePickerMode('BAKE');
          }
        }}
        onBuyIngredient={() => {
          const hasActive = uiState.ingredients.some((i) => !i.isArchived);
          if (!hasActive) {
            setCurrentTab(MigajaTab.PANTRY);
            setShowQuickCreateIngredient(true);
          } else {
            setShowRestockAny(true);
          }
        }}
        onRecordCash={() => setCashDialogInitialSale(true)}
      />

      {recipePickerMode !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setRecipePickerMode(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FBF8F3] border-[1.5px] border-[#4A2511] p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-semibold text-[#4A2511] mb-1">
              {recipePickerMode === 'QUOTE'
                ? '¿Qué pedido quieres cotizar?'
                : '¿Qué receta vas a hornear?'}
            </h2>
            {recipePickerMode === 'QUOTE' && (
              <p className="text-xs text-[#7A523B] mb-3">
                Elige una receta para ajustar unidades, peso por unidad (g) y copiar la lista de ingredientes.
              </p>
            )}
            {uiState.rawRecipes.length === 0 ? (
              <div className="space-y-3 mt-2">
                <p className="text-sm text-[#7A523B]">
                  Aún no tienes recetas guardadas. Crea tu primera receta para poder cotizar y escalar pedidos.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRecipePickerMode(null);
                    setCurrentTab(MigajaTab.RECIPES);
                    setIsCreatingRecipe(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#4A2511] text-white text-sm font-bold hover:bg-[#3A1C0D] cursor-pointer"
                >
                  Crear primera receta
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto mt-2">
                {uiState.recipeBreakdowns.map((bd) => (
                  <button
                    key={bd.recipeId}
                    type="button"
                    onClick={() => {
                      setRecipePickerMode(null);
                      setCurrentTab(MigajaTab.RECIPES);
                      setSelectedRecipeId(bd.recipeId);
                    }}
                    className="w-full text-left px-3.5 py-2.5 min-h-[44px] rounded-xl border-[1.5px] border-[#4A2511]/40 bg-white hover:bg-[#F5EDE0] cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[#4A2511]">
                      {bd.recipeName}
                    </div>
                    <div className="text-xs text-[#7A523B] tabular-nums">
                      Base: {bd.baseYield} {bd.yieldUnitName} · ~
                      {Math.round(bd.basePortionWeightGrams)} g c/u
                    </div>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setRecipePickerMode(null)}
                className="px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-[#7A523B] hover:bg-[#F5EDE0] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <RestockIngredientDialog
        open={restockTarget !== null || showRestockAny}
        ingredients={uiState.ingredients}
        initialIngredient={restockTarget}
        bcvRate={uiState.prefs.bcvRate}
        onDismiss={() => {
          setRestockTarget(null);
          setShowRestockAny(false);
        }}
        onConfirm={async (params) => {
          await restockIngredient(params);
          setRestockTarget(null);
          setShowRestockAny(false);
          showToast('Compra registrada en almacén');
        }}
      />

      <NewIngredientQuickDialog
        open={showQuickCreateIngredient}
        onDismiss={() => setShowQuickCreateIngredient(false)}
        onConfirm={async (params) => {
          await createIngredient({ ...params, recordCash: true });
          setShowQuickCreateIngredient(false);
          showToast('Insumo agregado al almacén');
        }}
      />

      <AdjustStockDialog
        ingredient={adjustTarget}
        onDismiss={() => setAdjustTarget(null)}
        onConfirm={async (newStockBase, note) => {
          if (!adjustTarget) return;
          await adjustIngredientStock(adjustTarget.id, newStockBase, note);
          setAdjustTarget(null);
          showToast('Stock ajustado');
        }}
      />

      <RecordCashDialog
        open={cashDialogInitialSale !== null}
        initialIsSale={cashDialogInitialSale ?? true}
        recipes={uiState.recipeBreakdowns}
        bcvRate={uiState.prefs.bcvRate}
        onDismiss={() => setCashDialogInitialSale(null)}
        onConfirm={async (params) => {
          await recordCashEntry(params);
          setCashDialogInitialSale(null);
          showToast('Movimiento guardado en caja');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MigajaProvider>
        <MigajaAppRoot />
      </MigajaProvider>
    </ErrorBoundary>
  );
}
