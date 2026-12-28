package http

import (
	"log/slog"
	"math"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/habibdefunc/kala-app/internal/usecase"
)

type ExampleController struct {
	UseCase *usecase.ExampleUseCase
	Log     *slog.Logger
}

func NewExampleController(useCase *usecase.ExampleUseCase, log *slog.Logger) *ExampleController {
	return &ExampleController{
		UseCase: useCase,
		Log:     log,
	}
}

func (c *ExampleController) Create(ctx *fiber.Ctx) error {
	req := new(model.CreateExampleRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse create example body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.Create(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	return ctx.Status(fiber.StatusCreated).JSON(model.WebResponse[*model.ExampleResponse]{
		Data: resp,
	})
}

func (c *ExampleController) List(ctx *fiber.Ctx) error {
	req := &model.SearchExampleRequest{
		Name: ctx.Query("name", ""),
		Page: ctx.QueryInt("page", 1),
		Size: ctx.QueryInt("size", 10),
	}

	responses, total, err := c.UseCase.Search(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	paging := &model.PageMetadata{
		Page:      req.Page,
		Size:      req.Size,
		TotalItem: total,
		TotalPage: int64(math.Ceil(float64(total) / float64(req.Size))),
	}

	return ctx.JSON(model.WebResponse[[]model.ExampleResponse]{
		Data:   responses,
		Paging: paging,
	})
}

func (c *ExampleController) Get(ctx *fiber.Ctx) error {
	req := &model.GetExampleRequest{
		ID: ctx.Params("id"),
	}

	resp, err := c.UseCase.Get(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.ExampleResponse]{
		Data: resp,
	})
}

func (c *ExampleController) Update(ctx *fiber.Ctx) error {
	req := new(model.UpdateExampleRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse update example body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}
	req.ID = ctx.Params("id")

	resp, err := c.UseCase.Update(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.ExampleResponse]{
		Data: resp,
	})
}

func (c *ExampleController) Delete(ctx *fiber.Ctx) error {
	req := &model.DeleteExampleRequest{
		ID: ctx.Params("id"),
	}

	if err := c.UseCase.Delete(ctx.UserContext(), req); err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[bool]{
		Data: true,
	})
}
