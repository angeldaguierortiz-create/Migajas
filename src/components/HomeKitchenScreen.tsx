import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Cookie,
  Download,
  Package,
  Share2,
  TrendingUp,
  X,
} from 'lucide-react';
import { MigajaUiState } from '../context/MigajaContext';
import { UnitConverter } from '../domain/unitConverter';
import { Ingredient } from '../types/migaja';
import {
  CookieEmptyState,
  DualCurrencyAmount,
  MigajaCard,
  PWAInstallButton,
} from './MigajaPrimitives';

interface HomeKitchenScreenProps {
  uiState: MigajaUiState;
  isCloudMode: boolean;
  isFirebaseAvailable: boolean;
  onOpenRecipe: (recipeId: string) => void;
  onGoToRecipes: () => void;
  onGoToPantry: () => void;
  onCreateRecipe: () => void;
  onRestockIngredient: (ing: Ingredient) => void;
  onShareBackup: () => void;
  onDownloadBackup: () => void;
  onDismissBackupBanner: () => void;
  onSignInGoogle: () => void;
}

export const HomeKitchenScreen: React.FC<HomeKitchenScreenProps> = ({
  uiState,
  isCloudMode,
  isFirebaseAvailable,
  onOpenRecipe,
  onGoToRecipes,
  onGoToPantry,
  onCreateRecipe,
  onRestockIngredient,
  onShareBackup,
  onDownloadBackup,
  onDismissBackupBanner,
  onSignInGoogle,
}) => {
  const bcvRate = uiState.prefs.bcvRate;
  const activeIngredientsCount = uiState.ingredients.filter(
    (i) => !i.isArchived
  ).length;
  const hasIngredients = activeIngredientsCount > 0;
  const hasRecipes = uiState.recipeBreakdowns.length > 0;
  const showTwoStepGuide = !hasIngredients || !hasRecipes;
  const showBackupBanner =
    uiState.prefs.hasUserActivity && !uiState.prefs.backupBannerDismissed;

  return (
    <div className="px-4 pt-4 pb-28 space-y-3.5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#4A2511]">
          Tu cocina
        </h1>
        <p className="text-[13px] text-[#7A523B] mt-0.5">
          Resumen del mes y lo que necesitas hornear hoy
        </p>
      </div>

      {/* Banner descartable tras primera actividad */}
      {showBackupBanner && (
        <MigajaCard containerColor="#F5EDE0" borderColor="#C67D3B">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2 flex-1">
              <h2 className="text-sm font-semibold text-[#4A2511]">
                {isCloudMode
                  ? 'Tus datos están sincronizados en la nube'
                  : 'Tus datos están en este dispositivo'}
              </h2>
              <p className="text-xs text-[#7A523B] leading-relaxed">
                {isCloudMode
                  ? 'Tu cuenta de Google respalda todo automáticamente. También puedes exportar una copia rápida por WhatsApp o correo.'
                  : 'Todo funciona sin internet ni cuenta. Si quieres, exporta una copia rápida por WhatsApp o correo, o sincroniza con Google.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onShareBackup}
                  data-testid="home_share_backup_button"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-[#4A2511] text-xs font-semibold text-[#4A2511] bg-white/70 hover:bg-white transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Exportar copia</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadBackup}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-[#4A2511]/40 text-xs font-semibold text-[#4A2511] hover:bg-white/60 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar .txt</span>
                </button>
                {!isCloudMode && isFirebaseAvailable && (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#4A2511] text-xs font-semibold text-white hover:bg-[#3A1C0D] transition-colors cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Sincronizar con Google</span>
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissBackupBanner}
              aria-label="Cerrar aviso"
              data-testid="home_dismiss_banner_button"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#7A523B] hover:bg-black/5 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </MigajaCard>
      )}

      {/* Botón de instalación PWA si está disponible en móvil/escritorio */}
      <PWAInstallButton />

      {/* Guía visual de 2 pasos al comenzar desde cero */}
      {showTwoStepGuide && (
        <MigajaCard containerColor="#F5EDE0" borderColor="#4A2511">
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#4A2511]">
                Empieza en 2 pasos
              </h2>
              <p className="text-xs text-[#7A523B] mt-0.5">
                Primero carga tus ingredientes y luego arma tu primera receta con su peso por porción.
              </p>
            </div>

            <div className="space-y-2.5">
              {/* Paso 1 */}
              <div className="rounded-xl bg-white border border-[#4A2511]/25 p-3 flex items-start gap-3">
                {hasIngredients ? (
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#4A2511] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#4A2511]">
                    Paso 1 · Registra tus insumos en Almacén
                  </div>
                  <p className="text-xs text-[#7A523B] mt-0.5 leading-relaxed">
                    {hasIngredients
                      ? `Listo · Ya tienes ${activeIngredientsCount} insumo(s) registrado(s).`
                      : 'Agrega harina, azúcar o mantequilla por gramos o kilos (1 kg = 1000 g). Si usas varias marcas, inclúyela en el nombre (ej. Harina PAN).'}
                  </p>
                  {!hasIngredients && (
                    <button
                      type="button"
                      onClick={onGoToPantry}
                      data-testid="guide_step1_pantry_button"
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#4A2511] text-white text-xs font-bold hover:bg-[#3A1C0D] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Ir a Almacén</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Paso 2 */}
              <div className="rounded-xl bg-white border border-[#4A2511]/25 p-3 flex items-start gap-3">
                {hasRecipes ? (
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      hasIngredients
                        ? 'bg-[#4A2511] text-white'
                        : 'bg-[#E5A96F]/50 text-[#4A2511]'
                    }`}
                  >
                    2
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#4A2511]">
                    Paso 2 · Crea tu primera receta
                  </div>
                  <p className="text-xs text-[#7A523B] mt-0.5 leading-relaxed">
                    {hasRecipes
                      ? `Listo · Tienes ${uiState.recipeBreakdowns.length} receta(s) guardada(s).`
                      : 'Calcula el costo real y escala tandas cambiando el peso de cada galleta o porción (ej. 50 g vs 20 g).'}
                  </p>
                  {!hasRecipes && (
                    <button
                      type="button"
                      onClick={onCreateRecipe}
                      data-testid="guide_step2_recipe_button"
                      className={`mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        hasIngredients
                          ? 'bg-[#4A2511] text-white hover:bg-[#3A1C0D]'
                          : 'border-[1.5px] border-[#4A2511] text-[#4A2511] hover:bg-[#F5EDE0]'
                      }`}
                    >
                      <span>Crear primera receta</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </MigajaCard>
      )}

      {/* Resumen del mes en $ y Bs. */}
      <div className="grid grid-cols-2 gap-3">
        <MigajaCard containerColor="#FFFFFF">
          <div className="flex items-center gap-1.5">
            <TrendingUp
              className={`w-[18px] h-[18px] shrink-0 ${
                uiState.monthlyProfitUsd >= 0
                  ? 'text-[#16A34A]'
                  : 'text-[#DC2626]'
              }`}
            />
            <span className="text-xs font-semibold text-[#7A523B] truncate">
              Ganancia del mes
            </span>
          </div>
          <div className="mt-2">
            <DualCurrencyAmount
              amountUsd={uiState.monthlyProfitUsd}
              bcvRate={bcvRate}
              usdClassName={`text-[22px] ${
                uiState.monthlyProfitUsd >= 0
                  ? 'text-[#16A34A]'
                  : 'text-[#DC2626]'
              }`}
              bsClassName="text-xs text-[#7A523B]"
            />
          </div>
        </MigajaCard>

        <MigajaCard containerColor="#FFFFFF">
          <div className="flex items-center gap-1.5">
            <Package className="w-[18px] h-[18px] text-[#C67D3B] shrink-0" />
            <span className="text-xs font-semibold text-[#7A523B] truncate">
              Gasto insumos
            </span>
          </div>
          <div className="mt-2">
            <DualCurrencyAmount
              amountUsd={uiState.monthlyIngredientSpendUsd}
              bcvRate={bcvRate}
              usdClassName="text-[22px] text-[#4A2511]"
              bsClassName="text-xs text-[#7A523B]"
            />
          </div>
        </MigajaCard>
      </div>

      {/* Máximo 2 alertas accionables */}
      {uiState.homeAlerts.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <h2 className="text-base font-bold text-[#4A2511]">
            Alertas de tu cocina
          </h2>
          {uiState.homeAlerts.map((alert, index) => {
            const bg = alert.isCritical ? '#FEE2E2' : '#FEF3C7';
            const border = alert.isCritical ? '#DC2626' : '#D97706';
            const actionLabel =
              alert.kind === 'LOW_STOCK' ? 'Reponer' : 'Revisar';
            const handleAction = () => {
              if (alert.kind === 'LOW_STOCK') {
                onRestockIngredient(alert.ingredient);
              } else {
                onOpenRecipe(alert.recipeId);
              }
            };

            return (
              <MigajaCard
                key={`${alert.kind}_${index}`}
                containerColor={bg}
                borderColor={border}
                onClick={handleAction}
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle
                    className="w-6 h-6 shrink-0"
                    style={{ color: border }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[#4A2511] truncate">
                      {alert.title}
                    </div>
                    <div className="text-xs text-[#7A523B] truncate">
                      {alert.subtitle}
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: border }}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white shrink-0"
                  >
                    {actionLabel}
                  </span>
                </div>
              </MigajaCard>
            );
          })}
        </div>
      )}

      {/* Accesos rápidos a recetas recientes */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-base font-bold text-[#4A2511]">
          Recetas listas para hornear
        </h2>
        <button
          type="button"
          onClick={onGoToRecipes}
          className="px-2 py-1.5 min-h-[40px] text-xs font-bold text-[#C67D3B] hover:underline cursor-pointer"
        >
          Ver todas
        </button>
      </div>

      {uiState.recipeBreakdowns.length === 0 ? (
        <CookieEmptyState
          title="Aún no tienes recetas"
          subtitle="Crea tu primera receta para ver costos, escalador de tandas y precio sugerido."
          actionLabel="Ir a Recetas"
          onActionClick={onGoToRecipes}
        />
      ) : (
        <div className="space-y-3">
          {uiState.recipeBreakdowns.slice(0, 4).map((recipe) => (
            <MigajaCard
              key={recipe.recipeId}
              onClick={() => onOpenRecipe(recipe.recipeId)}
              testId={`home_recipe_card_${recipe.recipeId}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-[46px] h-[46px] rounded-full bg-[#E5A96F]/35 border-[1.5px] border-[#4A2511] flex items-center justify-center shrink-0">
                  <Cookie className="w-6 h-6 text-[#4A2511]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-bold text-[#4A2511] truncate">
                    {recipe.recipeName}
                  </div>
                  <div className="text-xs text-[#7A523B] mt-0.5 truncate tabular-nums">
                    ~{UnitConverter.formatPortionWeightShort(recipe.basePortionWeightGrams)} c/u · Rinde {recipe.baseYield} {recipe.yieldUnitName}
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0">
                  <span className="text-[11px] font-medium text-[#C67D3B]">
                    Precio sug.
                  </span>
                  <DualCurrencyAmount
                    amountUsd={recipe.suggestedUnitPriceUsd}
                    bcvRate={bcvRate}
                    usdClassName="text-base text-[#4A2511]"
                    bsClassName="text-[11px] text-[#7A523B]"
                    align="right"
                  />
                </div>
                <ArrowRight className="w-[18px] h-[18px] text-[#4A2511] shrink-0" />
              </div>
            </MigajaCard>
          ))}
        </div>
      )}
    </div>
  );
};
