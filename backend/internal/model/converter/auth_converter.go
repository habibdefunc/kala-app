package converter

import (
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
)

func UserToResponse(user *entity.User) *model.UserResponse {
	return &model.UserResponse{
		ID:              user.ID,
		Name:            user.Name,
		Email:           user.Email,
		Bio:             user.Bio,
		ThemePreference: user.ThemePreference,
		Timezone:        user.Timezone,
		CreatedAt:       user.CreatedAt.UTC(),
	}
}

func UserToProfileResponse(user *entity.User, stats model.UserStatsResponse) *model.UserProfileResponse {
	return &model.UserProfileResponse{
		UserResponse: *UserToResponse(user),
		Stats:        stats,
	}
}