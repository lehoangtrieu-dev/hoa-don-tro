import { useState, useEffect } from "react";
import {
  Button,
  Input,
  Avatar,
  Label,
  Description,
  Select,
  ListBox,
  Tabs,
  Switch,
  Link,
} from "@heroui/react";
import {
  Eye,
  EyeSlash,
  Display,
  Sun,
  Moon,
  ArrowUpRightFromSquare,
} from "@gravity-ui/icons";
import { ModelSelector } from "./ModelSelector";
import Google from "/src/assets/google.svg";
import { auth, signInWithGoogle } from "./../../services/firebase";
import { type User, signOut } from "firebase/auth";
import type { RentalData, HouseConfig } from "../../type";
import {
  getSavedTheme,
  setThemePreference,
  type ThemeMode,
} from "../../utils/theme";

interface Props {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  data: RentalData;
  house: string;
  updateHouseConfig: (houseName: string, fields: Partial<HouseConfig>) => void;
  onSignedOut: () => void;
}

const AUTO_DELETE_OPTIONS = [
  { value: "never", label: "Không tự động xóa" },
  { value: "1", label: "Cũ hơn 1 tháng" },
  { value: "2", label: "Cũ hơn 2 tháng" },
  { value: "3", label: "Cũ hơn 3 tháng" },
  { value: "6", label: "Cũ hơn 6 tháng" },
  { value: "12", label: "Cũ hơn 12 tháng" },
];

export const AccountManagement = ({
  user,
  setUser,
  data,
  house,
  updateHouseConfig,
  onSignedOut,
}: Props) => {
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());
  const [aiEnabled, setAiEnabled] = useState(() => {
    return localStorage.getItem("aiEnabled") !== "false";
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    const savedApiKey = localStorage.getItem("apiKey");
    return savedApiKey ? savedApiKey : "";
  });

  const autoDeleteMonths = String(
    data[house]?.config?.autoDeleteMonths ?? "never",
  );

  useEffect(() => {
    localStorage.setItem("apiKey", apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem("aiEnabled", String(aiEnabled));
  }, [aiEnabled]);

  const handleGoogleSignIn = async () => {
    try {
      setUser(await signInWithGoogle());
    } catch (err) {
      console.error("Google sign-in failed:", err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setUser(null);
      onSignedOut();
    } catch (err) {
      console.error("Google sign-out failed:", err);
    }
  };

  return (
    <>
      {user ? (
        <div className="flex justify-between gap-2">
          <div className="flex items-center gap-2">
            <Avatar size="sm">
              <Avatar.Image
                alt={user?.displayName || "Người dùng"}
                src={user?.photoURL || ""}
              />
              <Avatar.Fallback>{user?.displayName?.[0] || "U"}</Avatar.Fallback>
            </Avatar>
            <div className="flex flex-col">
              <Label>{user?.displayName || "Người dùng"}</Label>
              <Description>{user?.email || ""}</Description>
            </div>
          </div>
          <div>
            <Button variant="danger-soft" onPress={handleSignOut}>
              Đăng Xuất
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          className="w-full"
          onPress={handleGoogleSignIn}
        >
          <img src={Google} alt="" />
          Đăng nhập bằng Google
        </Button>
      )}
      <div className="flex flex-col gap-4 mt-8">
        <div>
          <Label>Giao diện:</Label>
          <Tabs
            className="mt-2"
            selectedKey={theme}
            onSelectionChange={(key) => {
              if (!key) return;
              const nextTheme = String(key) as ThemeMode;
              setTheme(nextTheme);
              setThemePreference(nextTheme);
            }}
          >
            <Tabs.ListContainer>
              <Tabs.List>
                <Tabs.Tab id="auto">
                  <span className="flex items-center whitespace-nowrap gap-1.5">
                    <Display className="size-4" />
                    Tự động
                    <Tabs.Indicator />
                  </span>
                </Tabs.Tab>
                <Tabs.Tab id="light">
                  <span className="flex items-center gap-1.5">
                    <Sun className="size-4" />
                    Sáng
                    <Tabs.Indicator />
                  </span>
                </Tabs.Tab>
                <Tabs.Tab id="dark">
                  <span className="flex items-center gap-1.5">
                    <Moon className="size-4" />
                    Tối
                    <Tabs.Indicator />
                  </span>
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>
          </Tabs>
        </div>

        {house && (
          <div>
            <Select
              value={autoDeleteMonths}
              onChange={(key) => {
                if (!key) return;
                const val = String(key);
                updateHouseConfig(house, {
                  autoDeleteMonths: val === "never" ? "never" : Number(val),
                });
              }}
            >
              <Label>Tự động xóa hóa đơn cũ của "{house}":</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {AUTO_DELETE_OPTIONS.map((opt) => (
                    <ListBox.Item
                      id={opt.value}
                      key={opt.value}
                      textValue={opt.label}
                    >
                      {opt.label}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          </div>
        )}

        <div className="pt-2 border-t border-border/60 flex flex-col gap-4">
          <Switch
            isSelected={aiEnabled}
            onChange={setAiEnabled}
            className="w-full"
          >
            <Switch.Content className="w-full justify-between">
              <Label>Tự động quét số bằng AI</Label>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Content>
            <Description className="ps-0!">
              Tắt để chỉ lưu ảnh công tơ và tự nhập số thủ công
            </Description>
          </Switch>

          {aiEnabled && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Label>Mã kết nối Gemini:</Label>
                  <Link
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-accent flex items-center gap-1"
                  >
                    Lấy mã miễn phí
                    <ArrowUpRightFromSquare className="size-3" />
                  </Link>
                </div>
                <div className="flex gap-2 mt-2">
                  <Input
                    type={showApiKey ? "text" : "password"}
                    className="w-full"
                    placeholder="Nhập mã kết nối..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <Button
                    isIconOnly
                    variant="tertiary"
                    className="aspect-square"
                    onPress={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? <EyeSlash /> : <Eye />}
                  </Button>
                </div>
              </div>
              <ModelSelector apiKey={apiKey} />
            </>
          )}
        </div>
      </div>
    </>
  );
};
