"use client";

import PageWrapper from "@/app/components/block/PageWrapper";
import { CustomPagination } from "@/app/components/CustomPagination";
import { SearchInput } from "@/app/components/SearchInput";
import { usePagination } from "@/app/hooks/usePagination";
import { useSearch } from "@/app/hooks/useSearch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit, Eye, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
}

interface AdminListLayoutProps<T> {
  title: string;
  data: T[] | undefined;
  isLoading?: boolean;
  columns: Column<T>[];
  searchKeys: (keyof T | string)[];
  onAdd?: () => void;
  onView?: (item: T) => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  addButtonLabel?: string;
  emptyMessage?: string;
  itemsPerPage?: number;
  filterComponent?: React.ReactNode;
  // Pagination côté serveur
  totalItems?: number;
  /**
   * Page courante (1-based). En mode server-side, obligatoire.
   * En mode client-side, si fourni, la tranche affichée est calculée par le parent
   * (pratique pour synchroniser la page avec l’URL).
   */
  currentPage?: number;
  onPageChange?: (page: number) => void;
  serverSidePagination?: boolean;
  /**
   * Clé opaque qui, quand elle change, remet la pagination client à la page 1.
   * Utilisé quand les filtres changent depuis le parent.
   */
  filterKey?: string | number;
  /**
   * Recherche gérée par le parent (ex. filtre API côté serveur). Sans filtre local sur `data` :
   * indispensable quand `serverSidePagination` ne charge qu’une page.
   */
  controlledSearch?: {
    value: string;
    onChange: (value: string) => void;
  };
  /**
   * Valeur initiale de la barre de recherche (mode client-side uniquement).
   * Permet de restaurer la recherche depuis l’URL sans passer en mode controlledSearch.
   */
  initialSearchQuery?: string;
  searchPlaceholder?: string;
  /** Callback appelé quand la recherche interne change (pour sync URL en mode client-side). */
  onSearchChange?: (value: string) => void;
  /** Actions affichées à côté du bouton d’ajout (ex. export CSV). */
  headerActions?: React.ReactNode;
  /**
   * Choix du nombre de lignes par page (ex. [10, 20, 50, 100]), pagination côté
   * client uniquement. `itemsPerPage` est alors la valeur par défaut.
   */
  pageSizeOptions?: number[];
  /** Mémorise le choix dans le navigateur (localStorage) sous cette clé. */
  pageSizeStorageKey?: string;
}

/** Taille de page choisie, relue et mémorisée dans localStorage si une clé est fournie. */
function usePageSize(defaultSize: number, options?: number[], storageKey?: string) {
  const [size, setSize] = useState(defaultSize);
  useEffect(() => {
    if (!storageKey || !options?.length) return;
    const saved = Number(window.localStorage.getItem(storageKey));
    if (options.includes(saved)) setSize(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);
  const update = (next: number) => {
    setSize(next);
    if (storageKey) window.localStorage.setItem(storageKey, String(next));
  };
  return [size, update] as const;
}

export function AdminListLayout<T extends { id: string }>({
  title,
  data = [],
  isLoading = false,
  columns,
  searchKeys,
  onAdd,
  onView,
  onEdit,
  onDelete,
  addButtonLabel,
  emptyMessage,
  itemsPerPage: defaultItemsPerPage = 10,
  filterComponent,
  totalItems,
  currentPage: controlledCurrentPage,
  onPageChange,
  serverSidePagination = false,
  filterKey,
  controlledSearch,
  initialSearchQuery,
  searchPlaceholder,
  onSearchChange,
  headerActions,
  pageSizeOptions,
  pageSizeStorageKey,
}: AdminListLayoutProps<T>) {
  const t = useTranslations("pro.listLayout");
  const canChoosePageSize = !!pageSizeOptions?.length && !serverSidePagination;
  const [chosenPageSize, setChosenPageSize] = usePageSize(
    defaultItemsPerPage,
    pageSizeOptions,
    pageSizeStorageKey,
  );
  const itemsPerPage = canChoosePageSize ? chosenPageSize : defaultItemsPerPage;
  const [deleteItem, setDeleteItem] = useState<T | null>(null);

  // Recherche locale, sauf si le parent pilote (ex. recherche côté API server-side)
  const localSearch = useSearch({
    data,
    searchKeys: searchKeys as string[],
    initialQuery: initialSearchQuery,
  });

  const searchQuery = controlledSearch?.value ?? localSearch.searchQuery;

  const setSearchQuery = controlledSearch
    ? controlledSearch.onChange
    : (value: string) => {
        localSearch.setSearchQuery(value);
        onSearchChange?.(value);
      };

  const filteredData = controlledSearch ? data : localSearch.filteredData;

  // Pagination côté client
  const clientPagination = usePagination({
    data: filteredData,
    itemsPerPage,
  });

  // Quand filterKey ou la recherche change, remettre la pagination interne à la page 1
  useEffect(() => {
    if (!serverSidePagination) {
      clientPagination.setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  useEffect(() => {
    if (!serverSidePagination && !controlledSearch) {
      clientPagination.setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  // En mode client-side avec page externe, on calcule la tranche ici
  const isClientControlled = !serverSidePagination && controlledCurrentPage !== undefined;

  const currentPage = serverSidePagination
    ? (controlledCurrentPage ?? 1)
    : isClientControlled
    ? controlledCurrentPage
    : clientPagination.currentPage;

  const totalPages = serverSidePagination
    ? Math.ceil((totalItems || 0) / itemsPerPage)
    : Math.ceil(filteredData.length / itemsPerPage);

  const currentItems = serverSidePagination
    ? filteredData
    : isClientControlled
    ? filteredData.slice(
        (controlledCurrentPage - 1) * itemsPerPage,
        controlledCurrentPage * itemsPerPage
      )
    : clientPagination.currentItems;

  const handlePageChange = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    }
    if (!serverSidePagination && !isClientControlled) {
      clientPagination.setCurrentPage(page);
    }
  };

  const handleDelete = (item: T) => {
    setDeleteItem(item);
  };

  const confirmDelete = () => {
    if (deleteItem && onDelete) {
      onDelete(deleteItem);
      setDeleteItem(null);
    }
  };

  return (
    <PageWrapper
      title={title}
      buttonTitle={onAdd ? (addButtonLabel ?? t("add")) : undefined}
      handleClick={onAdd}
      icon={<Plus className="h-4 w-4" />}
      actions={headerActions}
    >
      {/* Filtres et Recherche */}
      <div className="mb-6 space-y-4">
        {filterComponent && (
          <div className="flex flex-wrap gap-4">{filterComponent}</div>
        )}
        <div className="flex items-center gap-4">
          <div className="flex-1 max-w-md">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={
                searchPlaceholder ??
                t("searchIn", { title: title.toLowerCase() })
              }
            />
          </div>
          <div className="text-sm text-gray-600">
            {serverSidePagination ? totalItems || 0 : filteredData.length}{" "}
            {title.toLowerCase()}
          </div>
        </div>
      </div>

      {/* Tableau Desktop / Cartes Mobile */}
      <div className="rounded-lg border bg-white shadow-sm">
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-12 flex-1" />
                <Skeleton className="h-12 flex-1" />
                <Skeleton className="h-12 flex-1" />
                <Skeleton className="h-12 w-24" />
              </div>
            ))}
          </div>
        ) : currentItems.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-gray-500 text-lg">{emptyMessage ?? t("empty")}</p>
          </div>
        ) : (
          <>
            {/* Vue Desktop - Tableau */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {/* Œil en tête de ligne : ouvrir la fiche sans scroller jusqu'aux actions */}
                    {onView && (
                      <TableHead className="w-[44px] px-2">
                        <span className="sr-only">{t("open")}</span>
                      </TableHead>
                    )}
                    {columns.map((column) => (
                      <TableHead key={column.key} className={column.className}>
                        {column.header}
                      </TableHead>
                    ))}
                    {(onView || onEdit || onDelete) && (
                      <TableHead className="text-right w-[120px]">
                        {t("actions")}
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentItems.map((item) => (
                    <TableRow key={item.id}>
                      {onView && (
                        <TableCell className="px-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onView(item)}
                            aria-label={t("open")}
                            title={t("open")}
                            className="h-8 w-8 p-0 hover:bg-[#F0F4F1] hover:text-[#53745D]"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      )}
                      {columns.map((column) => (
                        <TableCell
                          key={column.key}
                          className={column.className}
                        >
                          {column.render(item)}
                        </TableCell>
                      ))}
                      {(onView || onEdit || onDelete) && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {onView && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onView(item)}
                                className="h-8 w-8 p-0 hover:bg-[#F0F4F1] hover:text-[#53745D]"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            )}
                            {onEdit && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onEdit(item)}
                                className="h-8 w-8 p-0 hover:bg-[#F0F4F1] hover:text-[#53745D]"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {onDelete && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(item)}
                                    className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      {t("confirmDeleteTitle")}
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      {t("confirmDeleteDescription")}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>
                                      {t("cancel")}
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={confirmDelete}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      {t("delete")}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Vue Mobile - Cartes */}
            <div className="md:hidden space-y-4 p-4">
              {currentItems.map((item) => (
                <Card key={item.id} className="border border-gray-200">
                  <CardContent className="p-4 space-y-4">
                    {/* Contenu des colonnes */}
                    <div className="space-y-3">
                      {columns.map((column) => (
                        <div
                          key={column.key}
                          className="flex flex-col space-y-1 border-b border-gray-100 last:border-0 pb-3 last:pb-0"
                        >
                          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            {column.header}
                          </div>
                          <div className="text-sm text-gray-900">
                            {column.render(item)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Actions */}
                    {(onView || onEdit || onDelete) && (
                      <div className="flex items-center justify-end gap-2 pt-3 border-t">
                        {onView && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onView(item)}
                            className="h-9 px-3 hover:bg-[#F0F4F1] hover:text-[#53745D]"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            {t("view")}
                          </Button>
                        )}
                        {onEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onEdit(item)}
                            className="h-9 px-3 hover:bg-[#F0F4F1] hover:text-[#53745D]"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            {t("edit")}
                          </Button>
                        )}
                        {onDelete && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(item)}
                                className="h-9 px-3 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {t("delete")}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t("confirmDeleteTitle")}
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t("confirmDeleteDescription")}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={confirmDelete}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  {t("delete")}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Pagination et nombre de lignes par page */}
            {(totalPages > 1 ||
              (canChoosePageSize &&
                filteredData.length > Math.min(...pageSizeOptions!))) && (
              <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
                {canChoosePageSize ? (
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    {t("rowsPerPage")}
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setChosenPageSize(Number(e.target.value));
                        handlePageChange(1);
                      }}
                      className="h-8 rounded-md border border-gray-200 bg-white px-2 text-sm text-gray-900"
                    >
                      {pageSizeOptions!.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span />
                )}
                {totalPages > 1 && (
                  <CustomPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </PageWrapper>
  );
}
