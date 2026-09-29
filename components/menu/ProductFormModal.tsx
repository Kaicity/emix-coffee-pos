"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import {
  Category,
  Topping,
  Product,
  ProductSize,
} from "@/types/database.types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  saveProductAction,
  uploadProductImageAction,
} from "@/app/actions/menu";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Coffee, Upload, Plus, Trash2, Check } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { Textarea } from "../ui/textarea";

export interface ProductItemData extends Product {
  sizes: ProductSize[];
  topping_ids: string[];
}

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: ProductItemData | null;
  categories: Category[];
  toppings: Topping[];
}

const DEFAULT_SIZES = [
  { name: "Size S (Nhỏ)", price_adjustment: 0, is_default: true },
  { name: "Size M (Vừa)", price_adjustment: 6000, is_default: false },
  { name: "Size L (Lớn)", price_adjustment: 10000, is_default: false },
];

export default function ProductFormModal({
  isOpen,
  onClose,
  product,
  categories,
  toppings,
}: ProductFormModalProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [basePrice, setBasePrice] = useState<number>(30000);
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Sizes State
  const [sizes, setSizes] = useState<
    {
      id?: string;
      name: string;
      price_adjustment: number;
      is_default: boolean;
    }[]
  >([]);

  // Selected Toppings State
  const [selectedToppingIds, setSelectedToppingIds] = useState<string[]>([]);

  // Uploading & Submitting state
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"general" | "sizes" | "toppings">(
    "general",
  );

  // Sync state on product prop change
  useEffect(() => {
    if (product) {
      setName(product.name || "");
      setCategoryId(product.category_id || (categories[0]?.id ?? ""));
      setBasePrice(product.base_price || 0);
      setDescription(product.description || "");
      setImageUrl(product.image_url || "");
      setIsActive(product.is_active ?? true);
      setSizes(
        product.sizes?.map((s) => ({
          id: s.id,
          name: s.name,
          price_adjustment: s.price_adjustment,
          is_default: s.is_default,
        })) || [],
      );
      setSelectedToppingIds(product.topping_ids || []);
    } else {
      // New product defaults
      setName("");
      setCategoryId(categories[0]?.id ?? "");
      setBasePrice(30000);
      setDescription("");
      setImageUrl("");
      setIsActive(true);
      setSizes([...DEFAULT_SIZES]);
      setSelectedToppingIds(toppings.map((t) => t.id)); // Default enable all toppings
    }
    setActiveTab("general");
  }, [product, categories, toppings, isOpen]);

  // Handle Image Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước ảnh tối đa là 5MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Chỉ chấp nhận các tập tin hình ảnh (JPG, PNG, WebP, ...).");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      setIsUploadingImage(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await uploadProductImageAction(formData);
      if (!res.success || !res.imageUrl) {
        toast.error(
          res.error ||
            "Không thể tải ảnh lên. Bạn có thể dán đường link ảnh trực tiếp.",
        );
        return;
      }

      setImageUrl(res.imageUrl);
      toast.success("Tải ảnh lên thành công!");
    } catch {
      toast.error("Lỗi khi tải ảnh lên.");
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Sizes handlers
  const handleAddSize = () => {
    setSizes((prev) => [
      ...prev,
      {
        name: `Size ${String.fromCharCode(65 + prev.length)}`,
        price_adjustment: 5000,
        is_default: prev.length === 0,
      },
    ]);
  };

  const handleUpdateSize = (index: number, field: string, value: any) => {
    setSizes((prev) =>
      prev.map((s, i) => {
        if (i !== index) {
          // If setting this size to default, unset other defaults
          if (field === "is_default" && value === true) {
            return { ...s, is_default: false };
          }
          return s;
        }
        return { ...s, [field]: value };
      }),
    );
  };

  const handleRemoveSize = (index: number) => {
    setSizes((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      // Ensure at least one default if sizes exist
      if (updated.length > 0 && !updated.some((s) => s.is_default)) {
        updated[0].is_default = true;
      }
      return updated;
    });
  };

  // Topping toggles
  const handleToggleTopping = (toppingId: string) => {
    setSelectedToppingIds((prev) =>
      prev.includes(toppingId)
        ? prev.filter((id) => id !== toppingId)
        : [...prev, toppingId],
    );
  };

  const handleSelectAllToppings = () => {
    setSelectedToppingIds(toppings.map((t) => t.id));
  };

  const handleDeselectAllToppings = () => {
    setSelectedToppingIds([]);
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Vui lòng nhập tên món ăn");
      setActiveTab("general");
      return;
    }

    if (!categoryId) {
      toast.error("Vui lòng chọn danh mục");
      setActiveTab("general");
      return;
    }

    if (basePrice < 0) {
      toast.error("Giá gốc không được âm");
      setActiveTab("general");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await saveProductAction({
        id: product?.id,
        name: name.trim(),
        category_id: categoryId,
        base_price: Number(basePrice) || 0,
        description: description.trim() || null,
        image_url: imageUrl.trim() || null,
        is_active: isActive,
        sizes: sizes.map((s) => ({
          id: s.id,
          name: s.name.trim(),
          price_adjustment: Number(s.price_adjustment) || 0,
          is_default: Boolean(s.is_default),
        })),
        topping_ids: selectedToppingIds,
      });

      if (!res.success) {
        toast.error(res.error || "Không thể lưu món ăn");
        return;
      }

      toast.success(
        product?.id
          ? "Đã cập nhật món ăn thành công!"
          : "Đã tạo món ăn mới thành công!",
      );
      onClose();
      router.refresh();
    } catch {
      toast.error("Có lỗi xảy ra khi lưu món ăn");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-6 max-h-[90vh] flex flex-col">
        <DialogHeader className="pb-3 border-b border-stone-200">
          <DialogTitle className="text-lg font-bold text-stone-900">
            {product?.id
              ? `Chỉnh sửa: ${product.name}`
              : "Thêm món mới vào thực đơn"}
          </DialogTitle>
          <p className="text-xs text-stone-500">
            Cấu hình thông tin món, kích thước (size), toppings và hình ảnh hiển
            thị
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          {/* Tabs Navigation */}
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as any)}
            className="flex-1 flex flex-col min-h-0 pt-3"
          >
            <TabsList className="grid grid-cols-3 bg-stone-100 p-1 rounded-xl">
              <TabsTrigger value="general" className="text-xs font-bold">
                1. Thông tin chung & Ảnh
              </TabsTrigger>
              <TabsTrigger value="sizes" className="text-xs font-bold">
                2. Kích thước ({sizes.length})
              </TabsTrigger>
              <TabsTrigger value="toppings" className="text-xs font-bold">
                3. Toppings ({selectedToppingIds.length}/{toppings.length})
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: General Info & Image */}
            <TabsContent
              value="general"
              className="flex-1 overflow-y-auto py-3 space-y-4 pr-1"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="prod-name"
                    className="text-xs font-semibold text-stone-700"
                  >
                    Tên món <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="prod-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Cà Phê Muối E-Mix"
                    className="h-10 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="prod-category"
                    className="text-xs font-semibold text-stone-700"
                  >
                    Danh mục <span className="text-rose-500">*</span>
                  </Label>

                  <Select
                    value={categoryId}
                    onValueChange={setCategoryId}
                    required
                  >
                    <SelectTrigger
                      id="prod-category"
                      className="h-10 w-full rounded-xl border-stone-200 bg-white text-sm text-stone-900 focus:ring-amber-500/50"
                    >
                      <SelectValue placeholder="Chọn danh mục" />
                    </SelectTrigger>

                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="prod-price"
                    className="text-xs font-semibold text-stone-700"
                  >
                    Giá bán gốc (VNĐ) <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="prod-price"
                    type="number"
                    value={basePrice}
                    onChange={(e) =>
                      setBasePrice(parseInt(e.target.value) || 0)
                    }
                    step={1000}
                    min={0}
                    placeholder="VD: 35000"
                    className="h-10 text-sm font-mono"
                    required
                  />
                  <p className="text-[11px] text-stone-500">
                    Hiển thị:{" "}
                    <strong className="text-amber-800">
                      {formatCurrency(basePrice || 0)}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-6">
                  <Checkbox
                    id="prod-active"
                    checked={isActive}
                    onCheckedChange={(checked) => setIsActive(checked === true)}
                    className="size-4 rounded border-stone-300 data-[state=checked]:border-amber-600 data-[state=checked]:bg-amber-600"
                  />

                  <div>
                    <Label
                      htmlFor="prod-active"
                      className="cursor-pointer select-none text-xs font-medium text-stone-800"
                    >
                      Đang bán (Hiển thị trên POS)
                    </Label>

                    <p className="text-[11px] text-stone-400">
                      Bỏ chọn nếu món tạm ngưng phục vụ
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="prod-desc"
                  className="text-xs font-semibold text-stone-700"
                >
                  Mô tả hương vị / Thành phần
                </Label>

                <Textarea
                  id="prod-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Cà phê phin hòa quyện cùng sữa đặc và lớp foam muối béo ngậy..."
                  rows={3}
                />
              </div>

              {/* Image Section */}
              <div className="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
                <Label className="text-xs font-semibold text-stone-700">
                  Hình ảnh món ăn
                </Label>

                <div className="flex items-start gap-4">
                  {/* Image Preview Box */}
                  <div className="relative size-20 rounded-2xl bg-white border border-stone-200 overflow-hidden flex items-center justify-center shrink-0">
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt="Preview"
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <Coffee className="size-8 text-stone-300" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingImage}
                        className="text-xs font-bold gap-1.5 border-stone-300"
                      >
                        <Upload className="size-3.5" />
                        {isUploadingImage ? "Đang tải lên..." : "Tải ảnh lên"}
                      </Button>
                      {imageUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setImageUrl("")}
                          className="text-xs text-rose-600 hover:text-rose-800"
                        >
                          Xóa ảnh
                        </Button>
                      )}
                    </div>

                    <Input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Hoặc dán URL hình ảnh trực tiếp (https://...)"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Sizes Management (Task 6.3) */}
            <TabsContent
              value="sizes"
              className="flex-1 overflow-y-auto py-3 space-y-3 pr-1"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-800">
                    Danh sách kích thước (Size) của món
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Cấu hình chênh lệch giá so với giá bán gốc (0đ cho size
                    chuẩn)
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddSize}
                  className="text-xs font-bold gap-1 border-stone-300 text-stone-700"
                >
                  <Plus className="size-3.5" />
                  Thêm Size
                </Button>
              </div>

              {sizes.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-stone-200 rounded-2xl text-stone-400 text-xs">
                  Món ăn chưa có size nào. Bấm nút &quot;Thêm Size&quot; ở trên
                  để tạo kích thước.
                </div>
              ) : (
                <div className="space-y-2">
                  {sizes.map((size, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-stone-50 border border-stone-200 rounded-2xl flex items-center gap-3"
                    >
                      <div className="flex-1 space-y-1">
                        <Label className="text-[10px] font-semibold text-stone-500">
                          Tên Size
                        </Label>
                        <Input
                          value={size.name}
                          onChange={(e) =>
                            handleUpdateSize(idx, "name", e.target.value)
                          }
                          placeholder="VD: Size M (Vừa)"
                          className="h-9 text-xs bg-white"
                          required
                        />
                      </div>

                      <div className="w-36 space-y-1">
                        <Label className="text-[10px] font-semibold text-stone-500">
                          Giá chênh lệch (+/-)
                        </Label>
                        <Input
                          type="number"
                          value={size.price_adjustment}
                          onChange={(e) =>
                            handleUpdateSize(
                              idx,
                              "price_adjustment",
                              parseInt(e.target.value) || 0,
                            )
                          }
                          step={1000}
                          min={0}
                          className="h-9 text-xs font-mono bg-white"
                        />
                      </div>

                      <div className="pt-4 flex items-center gap-2">
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs text-stone-700 font-medium">
                          <input
                            type="radio"
                            name="default_size_radio"
                            checked={size.is_default}
                            onChange={() =>
                              handleUpdateSize(idx, "is_default", true)
                            }
                            className="size-4 text-amber-600 focus:ring-amber-500 cursor-pointer"
                          />
                          <span className="text-[11px]">Mặc định</span>
                        </label>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveSize(idx)}
                          className="size-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl"
                          title="Xóa size này"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* TAB 3: Toppings Management (Task 6.3) */}
            <TabsContent
              value="toppings"
              className="flex-1 overflow-y-auto py-3 space-y-3 pr-1"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-800">
                    Toppings áp dụng cho món này
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    Tích chọn những loại topping khách hàng có thể gọi kèm khi
                    order món
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAllToppings}
                    className="text-xs text-amber-700 hover:bg-amber-50 h-8 font-semibold"
                  >
                    Chọn tất cả
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleDeselectAllToppings}
                    className="text-xs text-stone-500 hover:bg-stone-100 h-8"
                  >
                    Bỏ chọn hết
                  </Button>
                </div>
              </div>

              {toppings.length === 0 ? (
                <div className="p-6 text-center border border-dashed border-stone-200 rounded-2xl text-stone-400 text-xs">
                  Chưa có danh sách Topping chung trong hệ thống.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {toppings.map((topping) => {
                    const isSelected = selectedToppingIds.includes(topping.id);
                    return (
                      <div
                        key={topping.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleToggleTopping(topping.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleToggleTopping(topping.id);
                          }
                        }}
                        className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer select-none ${
                          isSelected
                            ? "bg-amber-50/70 border-amber-400 text-stone-900"
                            : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`size-5 rounded-lg border flex items-center justify-center transition-colors ${
                              isSelected
                                ? "bg-amber-600 border-amber-600 text-white"
                                : "border-stone-300 bg-white"
                            }`}
                          >
                            {isSelected && (
                              <Check className="size-3.5 stroke-[3]" />
                            )}
                          </div>
                          <div>
                            <span className="text-xs font-bold block">
                              {topping.name}
                            </span>
                            <span className="text-[11px] font-mono text-amber-800 font-bold">
                              +{formatCurrency(topping.price)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Form Actions Footer */}
          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="border-stone-300 text-stone-700"
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              {isSubmitting
                ? "Đang lưu..."
                : product?.id
                  ? "Lưu thay đổi"
                  : "Tạo món mới"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
