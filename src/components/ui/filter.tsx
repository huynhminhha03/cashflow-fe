import * as React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export interface FilterField {
    type: "text" | "select" | "date";
    name: string;
    label: string;
    placeholder?: string;
    options?: { value: string; label: string }[];
}

interface FilterProps {
    fields: FilterField[];
    values: Record<string, string>;
    onChange: (values: Record<string, string>) => void;
    onClear?: () => void;
    className?: string;
}

export const Filter: React.FC<FilterProps> = ({ fields, values, onChange, onClear, className }) => {
    const handleChange = (name: string, value: string) => {
        onChange({ ...values, [name]: value });
    };

    return (
        <form className="w-full">
            <div className="flex flex-wrap gap-3 items-end">
                {fields.map((field) => {
                    switch (field.type) {
                        case 'text':
                            return (
                                <div key={field.name} className="flex flex-col min-w-[120px]">
                                    <label className="text-sm font-medium mb-1">{field.label}</label>
                                    <input
                                        type="text"
                                        name={field.name}
                                        value={values[field.name] || ''}
                                        onChange={e => handleChange(field.name, e.target.value)}
                                        className="border rounded px-2 py-1 text-sm"
                                    />
                                </div>
                            );
                        case 'select':
                            return (
                                <div key={field.name} className="flex flex-col min-w-[120px]">
                                    <label className="text-sm font-medium mb-1">{field.label}</label>
                                    <select
                                        name={field.name}
                                        value={values[field.name] || ''}
                                        onChange={e => handleChange(field.name, e.target.value)}
                                        className="border rounded px-2 py-1 text-sm"
                                    >
                                        <option value="">Chọn...</option>
                                        {field.options?.map((opt) => (
                                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                                        ))}
                                    </select>
                                </div>
                            );
                        case 'date':
                            return (
                                <div key={field.name} className="flex flex-col min-w-[140px]">
                                    <label className="text-sm font-medium mb-1">{field.label}</label>
                                    <input
                                        type="date"
                                        name={field.name}
                                        value={values[field.name] || ''}
                                        onChange={e => handleChange(field.name, e.target.value)}
                                        className="border rounded px-2 py-1 text-sm"
                                    />
                                </div>
                            );
                        default:
                            return null;
                    }
                })}
                {onClear && (
                    <Button variant="outline" onClick={onClear}>
                        Xóa bộ lọc
                    </Button>
                )}
            </div>
        </form>
    );
};

export default Filter;
