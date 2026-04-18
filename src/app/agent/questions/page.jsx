"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Loader2, MoreHorizontal, Edit, Trash2, X, Archive } from "lucide-react";
import { api } from "@/lib/api";
import Loader from "@/components/loader";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


export default function QuestionManagementPage() {
  const [settings, setSettings] = useState(null);
  const [giveaway, setGiveaway] = useState(null);
  const [allQuestions, setAllQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newGiveawayText, setNewGiveawayText] = useState("");
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [isSavingGiveaway, setIsSavingGiveaway] = useState(false);

  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [isUpdatingQuestion, setIsUpdatingQuestion] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await api('/api/agent/settings/questions');
        if (!response.success) {
          throw new Error(response.message || "Failed to load settings");
        }

        setSettings(response.data.settings);
        setGiveaway(response.data.giveaway);
        setNewGiveawayText(response.data.giveaway.giveawayText);
        setAllQuestions(response.data.questions);
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter(q => {
      const matchesTab = activeTab === 'all' || q.type === activeTab;
      const matchesSearch = q.questionText.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTab && matchesSearch;
    });
  }, [allQuestions, activeTab, searchQuery]);


  const handleGlobalToggle = async (type, value) => {
    setSettings(prev => (prev ? { ...prev, [type]: value } : null));
    try {
      const response = await api('/api/agent/settings', {
        method: 'PUT',
        body: { [type]: value },
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to save settings");
      }
      toast.success("Settings Saved successfully")
    } catch (error) {
      toast.error(error.message)
      setSettings(prev => (prev ? { ...prev, [type]: !value } : null));
    }
  };

  const handleQuestionToggle = async (questionId, value) => {
    setAllQuestions(prev =>
      prev.map(q => (q.id === questionId ? { ...q, isActive: value } : q))
    );
    try {
      const response = await api('/api/agent/questions/preference', {
        method: 'PUT',
        body: { questionId, isActive: value },
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to save new preference");
      }
      toast.success("New preference updated successfully")

    } catch (error) {
      toast.error(error.message)
      setAllQuestions(prev =>
        prev.map(q => (q.id === questionId ? { ...q, isActive: !value } : q))
      );
    }
  };

  const handleAddQuestion = async () => {
    if (!newQuestionText.trim()) return;
    setIsAddingQuestion(true);
    try {
      const res = await api('/api/agent/questions', {
        method: 'POST',
        body: { questionText: newQuestionText },
      });
      if (!res.success) {
        throw new Error(res.message || "Failed to add question");
      }
      toast.success("Question added successfully.");
      setAllQuestions(prev => [res.data, ...prev]);
      setNewQuestionText("");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsAddingQuestion(false);
    }
  };

  const handleClearEdit = () => {
    setEditingQuestionId(null);
    setNewQuestionText("");
  };

  const handleEditClick = (question) => {
    setEditingQuestionId(question.id);
    setNewQuestionText(question.questionText);
  };

  const handleUpdateQuestion = async () => {
    if (!newQuestionText.trim() || !editingQuestionId) 
      return;
    setIsUpdatingQuestion(true);
    try {
      const response = await api(`/api/agent/questions/${editingQuestionId}`, {
        method: 'PATCH',
        body: { questionText: newQuestionText },
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to update question");
      }
      setAllQuestions(prev =>
        prev.map(q => q.id === editingQuestionId ? { ...q, questionText: newQuestionText } : q)
      );
      toast.success("Question updated successfully.");
      handleClearEdit();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsUpdatingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    const toastId = toast.loading("Deleting question...");
    try {
      const response = await api(`/api/agent/questions/${questionId}`, {
        method: 'DELETE',
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to delete question");
      }

      setAllQuestions(prev => prev.filter(q => q.id !== questionId));
      toast.success("Question deleted successfully.", { id: toastId });
    } catch (error) {
      toast.error(error.message, { id: toastId });
    }
  };

  const handleSaveGiveaway = async () => {
    if (!giveaway)
      return;
    const oldText = giveaway.giveawayText;
    if (newGiveawayText === oldText)
      return;
    setIsSavingGiveaway(true);
    setGiveaway({ giveawayText: newGiveawayText });
    try {
      const response = await api('/api/agent/giveaway', {
        method: 'PUT',
        body: { giveawayText: newGiveawayText },
      });
      if (!response.success) {
        throw new Error(response.message || "Failed to save giveaway text");
      }
      toast.success("Giveaway text saved successfully.");
    } catch (error) {
      toast.error(error.message);
      setGiveaway({ giveawayText: oldText });
    }
    finally {
      setIsSavingGiveaway(false);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-center"><Loader /></div>;
  }
  if (error) {
    return <div className="p-6 text-center text-red-500">{error}</div>;
  }

  return (
    <div className="max-w-2xl mx-auto min-h p-6 space-y-8">
      <div>
        <div className="flex items-center justify-between">
          <Label className="text-lg font-bold">Turn on/off questions</Label>
          <Switch
            id="global-questions"
            checked={settings?.enableQuestions}
            onCheckedChange={(value) => handleGlobalToggle('enableQuestions', value)}
          />
        </div>

        {settings?.enableQuestions && (
          <div className="space-y-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="custom">Custom</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative">
              <Input
                placeholder="Search questions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>

            <div className="space-y-3">
              {filteredQuestions.map(q => (
                <Card key={q.id} className="flex flex-row items-center relative justify-start p-4 pr-10">
                  <Switch
                    checked={q.isActive}
                    onCheckedChange={(value) => handleQuestionToggle(q.id, value)}
                  />
                  <div>
                    <p className="font-medium">{q.questionText}</p>
                    <span className="text-xs text-gray-500 capitalize">{q.type}</span>
                  </div>

                  <div className=" absolute right-2 top-2 flex-shrink-0">
                    {q.type === 'custom' && (
                      <QuestionActions
                        question={q}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteQuestion}
                      />
                    )}

                  </div>
                </Card>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Input
                placeholder={editingQuestionId ? "Update question..." : "Add question..."}
                value={newQuestionText}
                onChange={(e) => setNewQuestionText(e.target.value)}
              />

              {editingQuestionId ? (
                <>
                  <Button
                    variant="default"
                    size="lg"
                    onClick={handleUpdateQuestion}
                    disabled={isUpdatingQuestion}
                  >
                    {isUpdatingQuestion ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Updating...
                      </>
                    ) : (
                      "Update"
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={handleClearEdit}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <Button
                  variant="default"
                  size="lg"
                  onClick={handleAddQuestion}
                  disabled={isAddingQuestion}
                >
                  {isAddingQuestion ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Adding...
                    </>
                  ) : (
                    "Add"
                  )}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <Label className="text-lg font-bold">Giveaway Text to Display</Label>
          <Switch
            id="global-giveaway"
            checked={settings?.enableGiveaway}
            onCheckedChange={(value) => handleGlobalToggle('enableGiveaway', value)}
          />
        </div>

        {settings?.enableGiveaway && (
          <div className="space-y-4">
            <Input
              placeholder="Enter for your chance to win a $25 gift certificate..."
              value={newGiveawayText}
              onChange={(e) => setNewGiveawayText(e.target.value)}
            />
            <Button
              variant="default"
              size="lg"
              onClick={handleSaveGiveaway}
              disabled={newGiveawayText === giveaway?.giveawayText || isSavingGiveaway}
            >
              {isSavingGiveaway ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function QuestionActions({ question, onEdit, onDelete }) {
  const [openDialog, setOpenDialog] = useState(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onEdit(question)}>
            <Edit className="mr-2 h-4 w-4" />
            <span>Edit</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDialog("delete")}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={openDialog === "delete"} onOpenChange={() => setOpenDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the question: "{question.questionText}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setOpenDialog(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(question.id);
                setOpenDialog(null);
              }}
              className="bg-red-500 text-white hover:bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}