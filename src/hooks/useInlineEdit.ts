import { useState } from 'react';
import { useToast } from './use-toast';

export interface UseInlineEditOptions<Entity> {
  onUpdate: (id: number, data: Partial<Entity>) => Promise<any>;
  onSuccess?: (updatedItem: Entity) => void;
}

export function useInlineEdit<Entity extends { id: number }>(
  options: UseInlineEditOptions<Entity>
) {
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [rowEdits, setRowEdits] = useState<Record<number, Partial<Entity>>>({});
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const startInlineEdit = (item: Entity) => {
    setEditingRowId(item.id);
    setRowEdits((prev) => ({
      ...prev,
      [item.id]: { ...item },
    }));
  };

  const updateInlineEdit = (id: number, field: keyof Entity, value: any) => {
    setRowEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value } as Partial<Entity>,
    }));
  };

  const cancelInlineEdit = (id: number) => {
    setEditingRowId((current) => (current === id ? null : current));
    setRowEdits((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const saveInlineEdit = async (id: number) => {
    const edits = rowEdits[id];
    if (!edits) return;

    try {
      setLoading(true);
      const response = await options.onUpdate(id, edits);
      if (response.success) {
        setEditingRowId(null);
        setRowEdits((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
        toast({
          title: 'Thành công',
          description: 'Cập nhật thành công'
        });
        if (options.onSuccess) {
          options.onSuccess(response.data);
        }
      }
    } catch (error) {
      toast({
        title: 'Lỗi',
        description: error instanceof Error ? error.message : 'Đã xảy ra lỗi',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const getRowEdits = (id: number) => {
    return rowEdits[id] || {};
  };

  return {
    editingRowId,
    loading,
    startInlineEdit,
    updateInlineEdit,
    cancelInlineEdit,
    saveInlineEdit,
    getRowEdits,
  };
}
